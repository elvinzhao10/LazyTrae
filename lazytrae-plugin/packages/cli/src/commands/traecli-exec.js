'use strict';

const { spawn, spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { constants, createReadStream } = require('node:fs');
const { access, realpath, stat } = require('node:fs/promises');
const path = require('node:path');
const { parseArgs } = require('node:util');

const OPTIONS = {
  executable: { type: 'string' },
  'expected-sha256': { type: 'string' },
  profile: { type: 'string' },
  sandbox: { type: 'string', default: 'read-only' },
  'skip-git-repo-check': { type: 'boolean' },
  ephemeral: { type: 'boolean' },
  'output-schema': { type: 'string' },
  check: { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
};

async function fingerprint(executable) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(executable, { highWaterMark: 1024 * 1024 })) hash.update(chunk);
  return hash.digest('hex');
}

async function resolveBinary(executable, digest) {
  if (!path.isAbsolute(executable ?? '') || !/^[a-f0-9]{64}$/i.test(digest ?? '')) {
    throw new Error('Use an absolute --executable path and its 64-character --expected-sha256.');
  }
  const resolved = await realpath(executable);
  await access(resolved, constants.R_OK | constants.X_OK);
  const before = await stat(resolved, { bigint: true });
  if (!before.isFile()) throw new Error('The executable must be a regular file.');
  const sha256 = await fingerprint(resolved);
  if (sha256 !== digest.toLowerCase()) throw new Error('TRAE CLI executable fingerprint differs.');
  return { resolved, before, sha256 };
}

async function assertSameBinary({ resolved, before, sha256 }) {
  const current = await stat(resolved, { bigint: true });
  const differentFile = ['dev', 'ino', 'size', 'mtimeNs'].some(field => before[field] !== current[field]);
  // macOS can update executable metadata on launch without changing its bytes.
  if (differentFile || (before.ctimeNs !== current.ctimeNs && await fingerprint(resolved) !== sha256)) {
    throw new Error('TRAE CLI executable changed during the capability check.');
  }
}

function checkExec(executable, selectedFlags) {
  const result = spawnSync(executable, ['exec', '--help'], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 8000, maxBuffer: 64 * 1024,
    windowsHide: true,
  });
  if (result.error) throw new Error(`TRAE CLI help check failed (${result.error.code ?? 'spawn error'}).`);
  const help = result.stdout ?? '';
  if (result.status !== 0 || !/\bexec\b[^\n]*\[PROMPT\]/i.test(help)
    || !selectedFlags.every(flag => help.includes(flag))) {
    throw new Error('The selected TRAE CLI did not advertise the required exec capabilities. Run its exec --help for details.');
  }
}

function runNative(executable, args) {
  return new Promise((resolve) => {
    const child = spawn(executable, args, { stdio: 'inherit', windowsHide: true });
    const forwardInterrupt = () => child.kill('SIGINT');
    const forwardTermination = () => child.kill('SIGTERM');
    process.on('SIGINT', forwardInterrupt);
    process.on('SIGTERM', forwardTermination);
    child.once('error', (error) => console.error(`lazytrae traecli-exec: ${error.message}`));
    child.once('close', (code, signal) => {
      process.off('SIGINT', forwardInterrupt);
      process.off('SIGTERM', forwardTermination);
      resolve(code ?? (signal === 'SIGINT' ? 130 : signal === 'SIGTERM' ? 143 : 1));
    });
  });
}

async function run(args) {
  try {
    const { values } = parseArgs({ args, options: OPTIONS });
    if (values.help) {
      console.log('Usage: lazytrae traecli-exec --executable <absolute-path> --expected-sha256 <digest> [--profile <name>] [--sandbox read-only|workspace-write] [--skip-git-repo-check] [--ephemeral] [--output-schema <file>] [--check]');
      console.log('Pipe the prompt to stdin. Stdout carries the native JSONL event stream. --check inspects capabilities without submitting a prompt.');
      return 0;
    }
    if (!['read-only', 'workspace-write'].includes(values.sandbox)) {
      throw new Error('--sandbox must be read-only or workspace-write.');
    }
    if (values.profile !== undefined && !/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/.test(values.profile)) {
      throw new Error('--profile must name a TRAE CLI profile.');
    }
    if (process.stdin.isTTY && !values.check) throw new Error('Pipe the task prompt to stdin or use --check.');
    const binary = await resolveBinary(values.executable, values['expected-sha256']);
    const flags = ['--json', '--sandbox'];
    if (values.profile) flags.push('--profile');
    if (values['skip-git-repo-check']) flags.push('--skip-git-repo-check');
    if (values.ephemeral) flags.push('--ephemeral');
    if (values['output-schema'] !== undefined) flags.push('--output-schema');
    checkExec(binary.resolved, flags);
    await assertSameBinary(binary);
    if (values.check) {
      console.log('TRAE CLI exec capabilities available. Account access and task execution remain unverified.');
      return 0;
    }
    const nativeArgs = ['exec', '--json', '--sandbox', values.sandbox];
    if (values.profile) nativeArgs.push('--profile', values.profile);
    if (values['skip-git-repo-check']) nativeArgs.push('--skip-git-repo-check');
    if (values.ephemeral) nativeArgs.push('--ephemeral');
    if (values['output-schema'] !== undefined) {
      nativeArgs.push('--output-schema', path.resolve(values['output-schema']));
    }
    return await runNative(binary.resolved, [...nativeArgs, '-']);
  } catch (error) {
    console.error(`lazytrae traecli-exec: ${error.message}`);
    return 2;
  }
}

module.exports = { run };

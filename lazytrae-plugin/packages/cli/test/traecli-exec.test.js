'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const cli = path.resolve(__dirname, '../bin/lazytrae.js');
const fixture = `#!/usr/bin/env node
const fs = require('node:fs');
const args = process.argv.slice(2);
if (args.join(' ') === 'exec --help') {
  console.log('Usage: traecli exec [OPTIONS] [PROMPT]');
  console.log('--json --sandbox --profile --skip-git-repo-check --ephemeral --output-schema');
} else {
  const prompt = fs.readFileSync(0, 'utf8');
  console.log(JSON.stringify({ fixture: true, argv: args, prompt, dir: process.cwd() }));
  console.log(JSON.stringify({ fixture: true, result: 'second event' }));
  process.exitCode = prompt === 'failure' ? 17 : 0;
}
`;

function setup(t, source = fixture) {
  const directory = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'lazytrae-exec-')));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const executable = path.join(directory, 'traecli');
  fs.writeFileSync(executable, source, { mode: 0o700 });
  const digest = createHash('sha256').update(source).digest('hex');
  function invoke(args, input, fingerprint = digest) {
    return spawnSync(process.execPath, [
      cli, '--root', directory, 'traecli-exec',
      '--executable', executable, '--expected-sha256', fingerprint, ...args,
    ], { encoding: 'utf8', input, timeout: 10000 });
  }
  return { directory, invoke };
}

test('streams exact native events and reads the prompt from stdin for a non-Git project', {
  skip: process.platform === 'win32' && 'POSIX executable fixture',
}, (t) => {
  const { directory, invoke } = setup(t);
  const prompt = '--literal prompt\nSummarize the uploaded engineering notes.\n';
  const result = invoke(['--profile', 'work', '--skip-git-repo-check'], prompt);
  assert.equal(result.status, 0, result.stderr);
  const events = result.stdout.trim().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(events, [
    { fixture: true, argv: ['exec', '--json', '--sandbox', 'read-only', '--profile', 'work', '--skip-git-repo-check', '-'], prompt, dir: directory },
    { fixture: true, result: 'second event' },
  ]);
});

test('returns the native execution exit code to automation callers', {
  skip: process.platform === 'win32' && 'POSIX executable fixture',
}, (t) => {
  const { invoke } = setup(t);
  const result = invoke(['--sandbox', 'workspace-write'], 'failure');
  assert.equal(result.status, 17, result.stderr);
  assert.match(result.stdout, /workspace-write/);
});

test('passes native ephemeral and schema arguments for one-shot structured work', {
  skip: process.platform === 'win32' && 'POSIX executable fixture',
}, (t) => {
  const { directory, invoke } = setup(t);
  const schema = path.join(directory, 'roster response.json');
  fs.writeFileSync(schema, '{"type":"object"}');
  const result = invoke(['--ephemeral', '--output-schema', 'roster response.json'], 'Summarize the roster.');
  assert.equal(result.status, 0, result.stderr);
  const [event] = result.stdout.trim().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(event.argv, ['exec', '--json', '--sandbox', 'read-only', '--ephemeral', '--output-schema', schema, '-']);
});

test('check mode proves help only and does not submit a prompt', {
  skip: process.platform === 'win32' && 'POSIX executable fixture',
}, (t) => {
  const { invoke } = setup(t);
  const result = invoke(['--check'], 'do not run');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Account access and task execution remain unverified/);
  assert.doesNotMatch(result.stdout, /fixture/);
});

test('refuses a pinned executable whose help lacks the native stream option', {
  skip: process.platform === 'win32' && 'POSIX executable fixture',
}, (t) => {
  const { invoke } = setup(t, fixture.replace('console.log(\'--json --sandbox', 'console.log(\'--sandbox'));
  const result = invoke([], 'do not run');
  assert.equal(result.status, 2);
  assert.match(result.stderr, /required exec capabilities/);
  assert.equal(result.stdout, '');
});

test('rejects an unpinned executable before starting it', {
  skip: process.platform === 'win32' && 'POSIX executable fixture',
}, (t) => {
  const { invoke } = setup(t);
  const result = invoke([], 'do not run', '0'.repeat(64));
  assert.equal(result.status, 2);
  assert.match(result.stderr, /fingerprint differs/);
  assert.equal(result.stdout, '');
});

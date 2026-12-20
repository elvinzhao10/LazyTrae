'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');
const { runCli } = require('./test-helpers');
const dashboard = require('../src/commands/dashboard');
const project = require('../src/lib/project-state');
const { projectId } = require('../src/lib/dashboard-state');

function fixture(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'lazytrae-workers-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, '.git'));
  return root;
}

function cli(root, ...args) {
  const result = runCli(args, { cwd: root });
  assert.equal(result.status, 0, result.stderr || result.stdout);
}

test('CLI lifecycle observations reach authenticated project telemetry with no run or approval authority', async t => {
  const root = fixture(t);
  cli(root, 'init', '--host', 'cli');
  const config = path.join(root, '.trae/cli/hooks.json');
  const { hooks } = JSON.parse(fs.readFileSync(config, 'utf8'));
  const emit = (event, id, overrides = {}) => {
    const hook = hooks[event][0].hooks[0];
    const [bin, file] = hook.command.split(' ');
    assert.equal(bin, 'node');
    const input = { hook_event_name: event, cwd: root, session_id: 'session-1', agent_id: id, agent_type: 'research',
      prompt: 'private instructions', ...overrides };
    const result = spawnSync(process.execPath, [file], { cwd: root, input: JSON.stringify(input), encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '');
  };
  emit('SubagentStart', 'child-1');
  emit('SubagentStart', 'child-2');
  emit('SubagentStop', 'child-1');
  emit('SubagentStop', undefined);
  emit('SubagentStart', 'out-of-scope', { cwd: os.tmpdir() });
  emit('SubagentStart', 'oversized', { prompt: 'x'.repeat(70000) });
  const log = path.join(root, '.lazytrae/logs/native-workers.jsonl');
  const text = fs.readFileSync(log, 'utf8');
  assert.doesNotMatch(text, /private instructions|out-of-scope|oversized/);
  const records = text.trim().split('\n').map(JSON.parse);
  assert.equal(records.length, 4);
  assert.ok(records.every(entry => entry.completion_authority === false));
  await project.init(root, { projectId: projectId(root) });
  const live = await dashboard.invoke(root, ['start', '--project-only']);
  try {
    const auth = await fetch(live.url + '/api/session', { method: 'POST', body: '{}', headers: {
      origin: live.url, 'content-type': 'application/json', 'x-dashboard-bootstrap': fs.readFileSync(live.credential_file, 'utf8'),
    } });
    assert.equal(auth.status, 200);
    const { token } = await auth.json();
    const response = await fetch(live.url + '/api/project/telemetry', { headers: { authorization: 'Bearer ' + token } });
    assert.equal(response.status, 200);
    const { native_workers: activity, run_id, monitor } = await response.json();
    assert.equal(run_id, null);
    assert.equal(monitor.available, false);
    assert.equal(activity.scope, 'project');
    assert.equal(activity.total, 2);
    assert.equal(activity.role_total, 1);
    assert.deepEqual(Object.fromEntries(activity.workers.map(entry => [entry.agent_id, entry.last_event])),
      { 'child-1': 'SubagentStop', 'child-2': 'SubagentStart' });
    fs.writeFileSync(log, 'x'.repeat(1024 * 1024 + 16) + '\n');
    emit('SubagentStart', 'recent-1');
    const latest = await fetch(live.url + '/api/project/telemetry', { headers: { authorization: 'Bearer ' + token } });
    assert.equal(latest.status, 200);
    assert.equal((await latest.json()).native_workers.workers[0].agent_id, 'recent-1');
  } finally {
    const stop = await dashboard.invoke(root, ['stop', '--project-only', '--port', String(live.identity.port)]);
    assert.equal(stop.cleanup, 'verified-absent');
  }
  cli(root, 'offboard', '--host', 'cli', '--yes');
  assert.equal(fs.existsSync(config), false);
  assert.equal(fs.existsSync(path.join(root, '.trae/cli/lazytrae-worker.cjs')), false);
});

test('CLI setup and offboarding preserve caller-owned hooks and the desktop route stays independent', t => {
  const root = fixture(t);
  cli(root, 'init', '--host', 'desktop');
  const config = path.join(root, '.trae/cli/hooks.json');
  assert.equal(fs.existsSync(config), false);
  fs.mkdirSync(path.dirname(config), { recursive: true });
  const caller = '{"hooks":{"Stop":[]}}\n';
  fs.writeFileSync(config, caller);
  cli(root, 'sync', '--host', 'cli');
  cli(root, 'offboard', '--host', 'cli', '--yes');
  assert.equal(fs.readFileSync(config, 'utf8'), caller);
});

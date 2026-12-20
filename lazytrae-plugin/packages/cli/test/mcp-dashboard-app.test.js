'use strict';
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const app = require('../src/mcp/dashboard-app');
const CLI_ROOT = path.resolve(__dirname, '..');
const roots = [path.join(CLI_ROOT, 'src/mcp'), path.resolve(CLI_ROOT, '../mcp/src')];
const capabilities = { extensions: { 'io.modelcontextprotocol/ui': { mimeTypes: [app.resource.mimeType] } } };
const request = (id, method, params) => ({ jsonrpc: '2.0', id, method, ...(params === undefined ? {} : { params }) });
const evidence = process.env.LAZYTRAE_APP_EVIDENCE_DIR;
const relativeCredential = `.lazytrae/dashboard/${'a'.repeat(64)}/credential`;
function record(name, value) {
  if (!evidence) return;
  fs.mkdirSync(evidence, { recursive: true });
  fs.writeFileSync(path.join(evidence, name), JSON.stringify(value, null, 2) + '\n');
}
function stdio(root, cwd, requests, env = {}, dashboardOnly = true) {
  const args = root === 'cli-route' ? [path.join(CLI_ROOT, 'bin/lazytrae.js'), '--root', cwd, 'mcp', '--dashboard-only']
    : ['-e', `require(${JSON.stringify(path.join(root, 'index.js'))}).main({dashboardOnly:${dashboardOnly}})`];
  const child = spawnSync(process.execPath, args, {
    cwd, env: { ...process.env, ...env, LAZYTRAE_PROJECT_ROOT: cwd }, encoding: 'utf8', timeout: 90000,
    input: requests.map(item => typeof item === 'string' ? item : JSON.stringify(item)).join('\n') + '\n',
  });
  assert.equal(child.status, 0, child.stderr);
  return child.stdout.trim().split('\n').map(line => JSON.parse(line));
}

test('both MCP entrypoints negotiate only the exact UI MIME type and reject malformed JSON-RPC', () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'lazytrae-app-protocol-'));
  try {
    for (const [index, root] of roots.entries()) {
      const requests = [
        request('cold', 'tools/list'), request(0, 'initialize'), request('plain', 'tools/list'),
        request(2, 'resources/list'), request(3, 'tools/call', { name: app.tool.name }),
        request(4, 'initialize', { capabilities }), request('apps', 'tools/list'),
        request(6, 'resources/list'), request(7, 'resources/read', { uri: app.resource.uri }),
        request(8, 'resources/read', { uri: 'file:///etc/passwd' }), request(9, 'resources/read', []),
        request(10, 'tools/call', { name: app.tool.name, arguments: { project_only: 'true' } }),
        request(11, 'tools/call', { name: app.tool.name, arguments: { url: 'https://example.com' } }),
        request(12, 'tools/call', { name: app.tool.name, arguments: { action: 'stop' } }),
        request(13, 'tools/call', { name: app.tool.name, arguments: { constructor: {} } }),
        { jsonrpc: '2.0', method: 'tools/call', params: { name: app.tool.name } },
        request('reset', 'initialize', { capabilities: { extensions: { 'io.modelcontextprotocol/ui': { mimeTypes: app.resource.mimeType } } } }),
        request('reset-list', 'tools/list'), request('reset-read', 'resources/read', { uri: app.resource.uri }),
        '{bad', request(false, 'ping'), '{"jsonrpc":"2.0","id":1e400,"method":"ping"}', request('alive', 'ping'),
      ];
      const replies = stdio(root, cwd, requests);
      record(`protocol-${index}.json`, replies);
      assert.equal(replies.length, requests.length - 1, 'notifications stay silent');
      const get = id => replies.find(item => item.id === id);
      for (const id of ['cold', 'plain', 'reset-list']) assert.deepEqual(get(id).result.tools.map(item => item.name), ['lazytrae.dashboard']);
      assert.deepEqual(get(0).result.capabilities, { tools: {} });
      assert.deepEqual(get(4).result.capabilities, app.capabilities(true));
      assert.deepEqual(get('apps').result.tools.map(item => item.name), ['lazytrae.dashboard', app.tool.name]);
      assert.equal(get('apps').result.tools[1]._meta.ui.resourceUri, app.resource.uri);
      assert.deepEqual(get(6).result.resources, [app.resource]);
      const resource = get(7).result.contents[0];
      assert.equal(resource.mimeType, app.resource.mimeType);
      assert.equal(resource.text, fs.readFileSync(path.join(root, 'dashboard-launcher.html'), 'utf8'));
      assert.deepEqual(resource._meta.ui, { csp: {}, permissions: {} });
      for (const id of [2, 3, 'reset-read']) assert.equal(get(id).error.code, -32601);
      for (const id of [8, 9, 10, 11, 12, 13]) assert.equal(get(id).error.code, -32602);
      assert.deepEqual(get('alive').result, {});
      assert.deepEqual(replies.filter(item => item.id === null).map(item => item.error.code), [-32700, -32600, -32600]);
      assert.deepEqual(fs.readdirSync(cwd), []);
      const full = stdio(root, cwd, [request(1, 'initialize', { capabilities }), request(2, 'tools/list')], {}, false);
      assert.equal(full[1].result.tools.length, 18);
      record(`full-registry-${index}.json`, full);
    }
  } finally { fs.rmSync(cwd, { recursive: true, force: true }); }
});

test('launcher projection rejects unsafe addresses and strips all non-launcher fields', () => {
  const invalid = ['https://127.0.0.1:80', 'http://localhost:80', 'http://127.0.0.1:0', 'http://127.0.0.1:65536',
    'http://127.0.0.1:80/path', 'http://127.0.0.1:80?key=secret', 'http://127.0.0.1:80#secret',
    'http://user:password@127.0.0.1:80', 'http://127.0.0.1.evil:80', 'http://127.0.0.1:80\n', null, 123];
  for (const url of invalid) assert.throws(() => app.launcherResult({ url, identity: { runId: null } }), /INVALID_DASHBOARD_URL/);
  assert.throws(() => app.launcherResult({ url: 'http://127.0.0.1:80' }), /INVALID_DASHBOARD_BINDING/);
  for (const credential_file of [undefined, relativeCredential, '/private/credential',
    `/private/.lazytrae/dashboard/${'a'.repeat(63)}/credential`,
    `/private/${relativeCredential}/../secret`, `/private/${relativeCredential}\n`]) {
    assert.throws(() => app.launcherResult({ url: 'http://127.0.0.1:80', identity: { runId: null }, credential_file }), /INVALID_DASHBOARD_CREDENTIAL_LOCATION/);
  }
  const result = app.launcherResult({ url: 'http://127.0.0.1:80', identity: { runId: null },
    credential: 'SECRET-CANARY', credential_file: `/private/SECRET-CANARY/${relativeCredential}`, token: 'SECRET-CANARY' });
  assert.deepEqual(result.structuredContent, { url: 'http://127.0.0.1:80', scope: 'project', credential_file: relativeCredential });
  assert.equal(JSON.stringify(result).includes('SECRET-CANARY'), false);
  record('projection.json', { rejected: invalid, result });
});

test('real stdio launcher preserves project/run binding, key isolation, and text open fallback', { timeout: 180000 }, async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'lazytrae-app-live-')));
  const dependencyRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'lazytrae-app-dependency-'));
  fs.symlinkSync(CLI_ROOT, path.join(dependencyRoot, 'lazytrae-ai'), 'dir');
  const project = require('../src/lib/project-state');
  const loopStore = require('../src/lib/loop-store');
  const dashboard = require('../src/commands/dashboard');
  try {
    const clean = stdio('cli-route', root, [request(1, 'initialize', { capabilities }),
      request(2, 'tools/call', { name: app.tool.name }),
      request(3, 'tools/call', { name: 'lazytrae.dashboard', arguments: { action: 'open' } }),
    ], { NODE_PATH: dependencyRoot });
    for (const reply of clean.slice(1)) assert.equal(reply.error.message, 'PROJECT_NOT_INITIALIZED');
    record('clean-workspace.json', clean);
    await project.init(root, { projectId: require('../src/lib/dashboard-state').projectId(root) });
    const loop = loopStore.defaultLoop();
    loop.run_id = 'launcher-run'; loop.loop_state = 'active';
    loop.goals = [{ id: 'goal-1', title: 'Launcher fixture', objective: 'Verify binding', status: 'pending', priority: 0, depends_on: [], successCriteria: [] }];
    loopStore.saveLoop(root, loop);
    for (const [index, entry] of [...roots, 'cli-route'].entries()) {
      const replies = stdio(entry, root, [request(1, 'initialize', { capabilities }),
        request(2, 'tools/call', { name: app.tool.name }),
        request(3, 'tools/call', { name: app.tool.name, arguments: { project_only: true } }),
        request(4, 'tools/call', { name: 'lazytrae.dashboard', arguments: { action: 'open', project_only: true } }),
      ], { NODE_PATH: dependencyRoot });
      assert.ok(replies[1].result, JSON.stringify(replies));
      assert.equal(replies[1].result.structuredContent.scope, 'run');
      assert.equal(replies[2].result.structuredContent.scope, 'project');
      assert.notEqual(replies[1].result.structuredContent.url, replies[2].result.structuredContent.url);
      const fallback = JSON.parse(replies[3].result.content[0].text);
      assert.equal(fallback.identity.runId, null);
      assert.equal(fallback.url, replies[2].result.structuredContent.url);
      assert.equal(fallback.browser_routes.desktop.surface, 'tool-panel-browser');
      const credential = fs.readFileSync(fallback.credential_file, 'utf8');
      for (const reply of replies.slice(1, 3)) {
        assert.deepEqual(Object.keys(reply.result.structuredContent).sort(), ['credential_file', 'scope', 'url']);
        assert.match(reply.result.structuredContent.credential_file, /^\.lazytrae\/dashboard\/[a-f0-9]{64}\/credential$/);
        assert.equal(JSON.stringify(reply).includes(credential), false);
        assert.equal(JSON.stringify(reply).includes(fallback.credential_file), false);
      }
      record(`live-${index}.json`, replies);
    }
  } finally {
    const stopped = await Promise.all([dashboard.invoke(root, ['stop']), dashboard.invoke(root, ['stop', '--project-only'])]);
    assert.ok(stopped.every(item => item.status === 'stopped'));
    record('cleanup.json', stopped);
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(dependencyRoot, { recursive: true, force: true });
  }
});

test('launcher bridge pins host origin, gates openLinks, and preserves manual fallback', () => {
  for (const canOpen of [false, true]) {
  const html = app.readResource().contents[0].text;
  const sent = []; const listeners = {}; const elements = {};
  const element = id => elements[id] ||= { hidden: false, addEventListener: (event, callback) => { listeners[`${id}:${event}`] = callback; } };
  const host = { postMessage: (message, origin) => sent.push({ message, origin }) };
  const window = { parent: host, addEventListener: (event, callback) => { listeners[event] = callback; } };
  const document = { documentElement: { dataset: {} }, querySelector: element, getElementById: element };
  vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], {
    window, document, setTimeout: () => 1, clearTimeout() {}, ResizeObserver: class { observe() {} disconnect() {} },
  });
  const receive = (data, origin = 'https://host.test', source = host) => listeners.message({ data: { jsonrpc: '2.0', ...data }, origin, source });
  assert.equal(sent[0].message.method, 'ui/initialize');
  receive({ id: 1, result: { protocolVersion: '2026-01-26', hostCapabilities: canOpen ? { openLinks: {} } : {} } });
  assert.equal(sent[1].message.method, 'ui/notifications/initialized');
  const result = { method: 'ui/notifications/tool-result', params: { structuredContent: { url: 'http://127.0.0.1:32123', scope: 'project', credential_file: relativeCredential } } };
  receive(result, 'https://foreign.test');
  assert.equal(elements.address.value, undefined);
  receive(result);
  assert.equal(elements.address.value, 'http://127.0.0.1:32123');
  assert.equal(elements['credential-file'].textContent, relativeCredential);
  assert.equal(elements.credential.hidden, false);
  assert.equal(elements.open.hidden, !canOpen);
  if (!canOpen) assert.match(elements.status.textContent, /paste this address/);
  listeners['open:click']({ isTrusted: false });
  assert.equal(sent.some(item => item.message.method === 'ui/open-link'), false);
  listeners['open:click']({ isTrusted: true });
  assert.equal(sent.some(item => item.message.method === 'ui/open-link'), canOpen);
  if (canOpen) {
    const open = sent.find(item => item.message.method === 'ui/open-link');
    assert.equal(open.origin, 'https://host.test');
    assert.equal(open.message.params.url, elements.address.value);
    receive({ id: open.message.id, error: { code: -32000, message: 'denied' } });
    assert.match(elements.status.textContent, /paste this address/);
    assert.equal(elements.open.disabled, false);
    listeners['open:click']({ isTrusted: true });
    receive({ id: sent.at(-1).message.id, result: { isError: true } });
    assert.match(elements.status.textContent, /^You can paste this address/);
    assert.equal(elements.open.disabled, false);
  }
  receive({ ...result, params: { structuredContent: { url: 'http://127.0.0.1:32123', scope: 'project' } } });
  assert.equal(elements.address.value, 'http://127.0.0.1:32123');
  assert.equal(elements.entry.hidden, false);
  assert.equal(elements.open.hidden, !canOpen);
  assert.equal(elements.credential.hidden, true);
  assert.match(elements.status.textContent, /Run Open dashboard again/);
  receive({ ...result, params: { structuredContent: { url: 'https://evil.test', scope: 'project' } } });
  assert.equal(elements.entry.hidden, true);
  assert.equal(elements.credential.hidden, true);
  receive({ ...result, params: { structuredContent: { ...result.params.structuredContent, credential_file: '<img src=x onerror=alert(1)>' } } });
  assert.equal(elements['credential-file'].textContent, '');
  receive({ id: 'teardown', method: 'ui/resource-teardown' });
  assert.equal(sent.at(-1).message.id, 'teardown');
  record(`bridge-${canOpen}.json`, { sent, invalidAddressHidden: elements.entry.hidden, fallbackVerified: true });
  }
});

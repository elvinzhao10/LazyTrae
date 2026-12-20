'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { mkdtemp, realpath, rm, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { readReceipt, sign } = require('../src/lib/dashboard-service-identity');

test('stale PID recovery ignores unrelated HTTP but rejects a dashboard challenge without disclosing credentials', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'dashboard-stale-pid-')));
  const credential = 'fixture-only-bootstrap';
  let status = 401;
  let received = [];
  const server = createServer((req, res) => {
    received.push({ path: req.url, bootstrap: req.headers['x-dashboard-bootstrap'] });
    req.resume();
    res.writeHead(status).end();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const options = { directory: root, projectRoot: root, projectId: 'project:stale', runId: null };
  const identity = { projectRoot: root, projectId: options.projectId, runId: null,
    pid: 2147483647, port: server.address().port, started: 'stale-start', instance: 'a'.repeat(64) };
  try {
    await writeFile(join(root, 'credential'), credential, { mode: 0o600 });
    await writeFile(join(root, 'receipt.json'), JSON.stringify({ identity, signature: sign(credential, identity) }), { mode: 0o600 });
    await assert.rejects(readReceipt(options), { code: 'IDENTITY_MISMATCH' });
    status = 204;
    assert.equal((await readReceipt(options)).absent, true);
    assert.deepEqual(received, [
      { path: '/internal/challenge', bootstrap: undefined },
      { path: '/internal/challenge', bootstrap: undefined },
    ]);
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    assert.equal((await readReceipt(options)).absent, true);
  } finally {
    if (server.listening) await new Promise(resolve => server.close(resolve));
    await rm(root, { recursive: true, force: true });
  }
});

'use strict';
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const launcher = path.resolve(__dirname, '../bin/lazytrae.js');

function invoke(root, args, cwd) {
  const env = { ...process.env };
  delete env.LAZYTRAE_PROJECT_ROOT;
  const result = spawnSync(process.execPath, [launcher, ...(root ? ['--root', root] : []), ...args], {
    cwd, env, encoding: 'utf8', timeout: 60000,
  });
  assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}\n${result.stdout}`);
  return result.stdout;
}

function parentFiles(root, child) {
  const files = {};
  const visit = directory => {
    for (const name of fs.readdirSync(directory)) {
      const file = path.join(directory, name);
      if (file === child) continue;
      if (fs.lstatSync(file).isDirectory()) visit(file);
      else files[path.relative(root, file)] = fs.readFileSync(file, 'base64');
    }
  };
  visit(root);
  return files;
}

test('explicit root pins a fresh nested project across init, read, dashboard and MCP', t => {
  // Given: an initialized parent repository and a fresh child selected by absolute path.
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'lazytrae-explicit-root-')));
  const parent = path.join(root, 'Parent Repository');
  const child = path.join(parent, 'Artifact Project');
  fs.mkdirSync(path.join(parent, '.git'), { recursive: true });
  fs.mkdirSync(child);
  let live = false;
  try {
    const parentProject = JSON.parse(invoke(parent, ['project', 'init', '--actor', 'test'], root));
    const before = parentFiles(parent, child);
    assert.equal(JSON.parse(invoke(null, ['project', 'read'], child)).project_id, parentProject.project_id,
      'implicit detection still selects the enclosing repository');

    // When: a fresh child is explicitly selected before any child marker exists.
    const fresh = JSON.parse(invoke(child, ['project', 'read'], root));
    assert.equal(fresh.initialized, false, 'explicit root must not read the parent project');
    assert.deepEqual(fs.readdirSync(child), [], 'read must not initialize the child');
    const exported = JSON.parse(invoke(child, ['mcp', '--dashboard-only', '--print-config'], root));
    assert.equal(exported.mcpServers['lazytrae-dashboard'].args[2], child);
    invoke(child, ['init', '--host', 'desktop'], root);
    assert.ok(fs.existsSync(path.join(child, '.trae', 'mcp.json')));
    assert.deepEqual(parentFiles(parent, child), before, 'init must preserve the enclosing repository');
    const project = JSON.parse(invoke(child, ['project', 'init', '--actor', 'test'], root));
    assert.notEqual(project.project_id, parentProject.project_id);
    assert.equal(JSON.parse(invoke(child, ['project', 'read'], root)).project_id, project.project_id);

    // Then: the real dashboard and connector retain the same child scope.
    const opened = JSON.parse(invoke(child, ['dashboard', 'open', '--project-only'], root));
    live = true;
    assert.equal(opened.identity.projectRoot, child);
    assert.equal(opened.identity.projectId, project.project_id);
    const status = JSON.parse(invoke(child, ['dashboard', 'status', '--project-only'], root));
    assert.deepEqual(status.identity, opened.identity);
    assert.equal(JSON.parse(invoke(child, ['dashboard', 'stop', '--project-only'], root)).cleanup, 'verified-absent');
    live = false;
    assert.deepEqual(parentFiles(parent, child), before, 'child actions must preserve parent bytes');
    t.diagnostic(JSON.stringify({ explicit_root_preserved: true, parent_unchanged: true,
      cli_mcp_dashboard_scope_matches: true, implicit_parent_detection: true, service_stopped: true }));
  } finally {
    if (live) invoke(child, ['dashboard', 'stop', '--project-only'], root);
    fs.rmSync(root, { recursive: true, force: true });
  }
});

'use strict';
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const CLI_ROOT = path.resolve(__dirname, '..');
const CLI_ENTRY = path.join(CLI_ROOT, 'src', 'index.js');
const MCP_ROOT = path.resolve(CLI_ROOT, '..', 'mcp');
const VENDORED_PROJECT = path.join(CLI_ROOT, 'shared', 'project');
const VENDOR_SIDECAR = path.join(CLI_ROOT, 'shared', 'project.vendor.json');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const resources = { roots: [], packs: [], preservedPackedDependency: null, packedDependencyInstalled: false };
process.on('exit', () => {
  process.stdout.write(`PROJECT_ADAPTER_CLEANUP ${JSON.stringify(resources)}\n`);
});

function tempRoot(prefix) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `lazytrae-project-${prefix}-`)));
  resources.roots.push(root);
  return root;
}
function dispose(root) {
  fs.rmSync(root, { recursive: true, force: true });
  const index = resources.roots.indexOf(root);
  if (index !== -1) resources.roots.splice(index, 1);
}
function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}
function inventory(root, prefix = '') {
  const output = {};
  for (const entry of fs.readdirSync(path.join(root, prefix), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    const absolute = path.join(root, relative);
    if (entry.isDirectory()) output[relative] = { type: 'directory' };
    else output[relative] = { type: 'file', sha256: sha256(fs.readFileSync(absolute)) };
    if (entry.isDirectory()) Object.assign(output, inventory(root, relative));
  }
  return output;
}
function cli(root, args, options = {}) {
  const result = spawnSync(process.execPath, [CLI_ENTRY, ...args], {
    cwd: root, encoding: 'utf8', timeout: 90000,
    input: options.input, maxBuffer: 16 * 1024 * 1024,
  });
  return { status: result.status, stdout: result.stdout.trim(), stderr: result.stderr.trim() };
}
function projectCommand(root, command, actor = 'local:adapter-test') {
  return cli(root, ['project', 'command', '--actor', actor], { input: JSON.stringify(command) });
}
function projectIdOf(root) {
  return `trae:${sha256(fs.realpathSync(root))}`;
}
function commandEnvelope(root, commandId, revision, operation, payload) {
  return { schema_version: 1, command_id: commandId, project_id: projectIdOf(root),
    expected_revision: revision, operation, payload };
}
function seedNativeLoop(root, runId = 'run-project-adapter') {
  const goal = {
    id: 'goal-1', title: 'Search goal', objective: 'Deliver offline search', status: 'pending',
    priority: 0, depends_on: [],
    successCriteria: [{ id: 'goal-1-c1', scenario: 'Search works offline', essential: true }],
  };
  fs.mkdirSync(path.join(root, '.lazytrae', 'state'), { recursive: true });
  fs.mkdirSync(path.join(root, '.lazytrae', 'loop', runId), { recursive: true });
  const loop = { version: 1, run_id: runId, loop_state: 'active', revision: 1, goals: [goal],
    brief_path: `.lazytrae/loop/${runId}/brief.md`, goals_path: `.lazytrae/loop/${runId}/goals.json`,
    ledger_path: `.lazytrae/loop/${runId}/ledger.jsonl` };
  fs.writeFileSync(path.join(root, '.lazytrae', 'state', 'active-loop.json'), `${JSON.stringify(loop, null, 2)}\n`);
  fs.writeFileSync(path.join(root, '.lazytrae', 'loop', runId, 'goals.json'), `${JSON.stringify([goal], null, 2)}\n`);
  return loop;
}
const REQUIREMENTS = '# Requirements\n\n## feature:notes — Personal notes\n\nOriginal source content.\n\n## requirement:offline — Work without a network\n\nAll primary workflows run offline.\n';
const PLAN_DOCUMENT = '# Search plan\n\nDeliver search over the stored notes.\n';

function registerProjectFixture(root) {
  fs.mkdirSync(path.join(root, 'docs', 'plans'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs', 'requirements.md'), REQUIREMENTS);
  fs.writeFileSync(path.join(root, 'docs', 'plans', 'search.md'), PLAN_DOCUMENT);
}

// The full accepted round trip every later test builds on. Returns the
// command results for assertions and the final revision.
function driveAcceptedRoundTrip(root) {
  const results = {};
  const requirementsHash = sha256(REQUIREMENTS);
  const planHash = sha256(PLAN_DOCUMENT);
  const steps = [
    ['cmd:register-requirements', 0, 'register_source',
      { id: 'source:requirements', path: 'docs/requirements.md', role: 'requirements' }],
    ['cmd:record-baseline', 1, 'record_baseline_items',
      { items: [
        { id: 'feature:notes', kind: 'feature', state: 'accepted',
          source: { source_id: 'source:requirements', sha256: requirementsHash, anchor_id: 'heading:feature:notes — Personal notes' } },
        { id: 'requirement:offline', kind: 'requirement', state: 'accepted', strength: 'binding',
          source: { source_id: 'source:requirements', sha256: requirementsHash, anchor_id: 'heading:requirement:offline — Work without a network' } },
      ] }],
    ['cmd:register-plan-source', 2, 'register_source',
      { id: 'source:search', path: 'docs/plans/search.md', role: 'plan' }],
    ['cmd:register-plan', 3, 'register_plan',
      { id: 'plan:search',
        source: { source_id: 'source:search', sha256: planHash, anchor_id: 'document' },
        declared_lifecycle: 'planned',
        baseline_refs: [
          { item_id: 'feature:notes', item_revision: 1 },
          { item_id: 'requirement:offline', item_revision: 1 },
        ] }],
  ];
  let revision = 0;
  for (const [commandId, expectedRevision, operation, payload] of steps) {
    assert.equal(expectedRevision, revision, `fixture step ordering for ${commandId}`);
    const result = projectCommand(root, commandEnvelope(root, commandId, expectedRevision, operation, payload));
    assert.equal(result.status, 0, `${commandId} failed: ${result.stderr}`);
    const parsed = JSON.parse(result.stdout);
    assert.equal(parsed.receipt.status, 'saved', `${commandId} receipt: ${result.stdout.slice(0, 400)}`);
    revision = parsed.receipt.revision;
    results[commandId] = parsed;
  }
  return { results, revision, requirementsHash, planHash };
}

test('vendored project tree matches the pinned vendor manifest byte for byte', () => {
  assert.equal(fs.existsSync(VENDOR_SIDECAR), true, 'shared/project.vendor.json sidecar must exist');
  const manifest = JSON.parse(fs.readFileSync(VENDOR_SIDECAR, 'utf8'));
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.source.repository, 'https://github.com/elvinzhao10/LazyBuddy');
  assert.match(manifest.source.revision, /^[a-f0-9]{40}$/);
  assert.equal(manifest.source.path, 'lazybuddy-plugin/shared/project');
  for (const entrypoint of ['contract.mjs', 'model.mjs', 'history.mjs', 'projection.mjs', 'cli.mjs']) {
    assert.equal(manifest.boundary.entrypoints.includes(entrypoint), true, `boundary entrypoint ${entrypoint}`);
  }
  const records = manifest.files.map(record => `${record.path}\0${record.bytes}\0${record.sha256}\n`).join('');
  assert.equal(sha256(Buffer.from(records)), manifest.source.treeSha256, 'manifest tree hash must match its own records');
  const onDisk = inventory(VENDORED_PROJECT);
  for (const record of manifest.files) {
    const absolute = path.join(VENDORED_PROJECT, record.path);
    assert.equal(fs.existsSync(absolute), true, `missing vendored file ${record.path}`);
    const bytes = fs.readFileSync(absolute);
    assert.equal(bytes.length, record.bytes, `byte length drift at ${record.path}`);
    assert.equal(sha256(bytes), record.sha256, `sha256 drift at ${record.path}`);
  }
  const manifestPaths = new Set(manifest.files.map(record => record.path));
  const directories = new Set(manifest.files.map(record => path.posix.dirname(record.path)));
  for (const [relative, described] of Object.entries(onDisk)) {
    if (described.type === 'file') {
      assert.equal(manifestPaths.has(relative), true, `unpinned extra vendored file at ${relative}`);
    } else {
      assert.equal(directories.has(relative), true, `unpinned extra vendored directory at ${relative}`);
    }
  }
});

test('real CLI init/read/command round trip in a temp fixture with replay and conflict semantics', () => {
  const root = tempRoot('round-trip');
  try {
    registerProjectFixture(root);
    const initialized = cli(root, ['project', 'init', '--actor', 'local:adapter-test']);
    assert.equal(initialized.status, 0, initialized.stderr);
    const initResult = JSON.parse(initialized.stdout);
    assert.equal(initResult.initialized, true);
    assert.equal(initResult.project_id, projectIdOf(root));
    assert.equal(initResult.revision, 0);
    assert.equal(fs.existsSync(path.join(root, '.lazyseries/project.json')), true, 'explicit init creates the neutral registry');
    const registry = JSON.parse(fs.readFileSync(path.join(root, '.lazyseries/project.json'), 'utf8'));
    assert.equal(registry.project_id, projectIdOf(root));
    assert.equal(registry.runtime, 'LazyTrae');
    assert.deepEqual(registry.sources, []);

    const { results, revision, requirementsHash } = driveAcceptedRoundTrip(root);
    assert.equal(revision, 4);
    assert.equal(results['cmd:record-baseline'].snapshot.baseline_revision, 1);

    const read = cli(root, ['project', 'read']);
    assert.equal(read.status, 0, read.stderr);
    const readResult = JSON.parse(read.stdout);
    assert.equal(readResult.initialized, true);
    assert.equal(readResult.project_id, projectIdOf(root));
    const snapshot = readResult.snapshot;
    assert.equal(snapshot.runtime, 'LazyTrae');
    assert.equal(snapshot.revision, 4);
    assert.deepEqual(snapshot.sources.map(source => [source.id, source.observation.status]),
      [['source:requirements', 'current'], ['source:search', 'current']]);
    assert.deepEqual(snapshot.items.map(item => [item.id, item.kind, item.state, item.revision]),
      [['feature:notes', 'feature', 'accepted', 1], ['requirement:offline', 'requirement', 'accepted', 1]]);
    assert.equal(snapshot.plans.length, 1);
    const plan = snapshot.plans[0];
    assert.equal(plan.id, 'plan:search');
    assert.equal(plan.title, 'Search plan');
    assert.equal(plan.declared_lifecycle, 'planned');
    assert.equal(plan.alignment, 'unassessed');
    assert.equal(plan.baseline_reference_status, 'current');
    assert.deepEqual(snapshot.summary.unassigned_item_ids, [], 'both accepted items have a contributing plan');
    assert.deepEqual(snapshot.identity, { repository_key: registry.repository_key, basis: 'registry', legacy_repository_key: null });

    // Replay of an accepted command returns the retained receipt byte-equal.
    const replay = projectCommand(root, commandEnvelope(root, 'cmd:register-plan', 3, 'register_plan', {
      id: 'plan:search',
      source: { source_id: 'source:search', sha256: sha256(PLAN_DOCUMENT), anchor_id: 'document' },
      declared_lifecycle: 'planned',
      baseline_refs: [
        { item_id: 'feature:notes', item_revision: 1 },
        { item_id: 'requirement:offline', item_revision: 1 },
      ],
    }));
    assert.equal(replay.status, 0, replay.stderr);
    assert.equal(JSON.stringify(JSON.parse(replay.stdout).receipt), JSON.stringify(results['cmd:register-plan'].receipt));

    // A stale expected_revision yields a typed conflict receipt and no new revision.
    const conflict = projectCommand(root, commandEnvelope(root, 'cmd:stale-write', 0, 'register_source',
      { id: 'source:requirements', path: 'docs/requirements.md', role: 'requirements' }));
    assert.equal(conflict.status, 0, conflict.stderr);
    const conflictResult = JSON.parse(conflict.stdout);
    assert.equal(conflictResult.receipt.status, 'conflict');
    assert.equal(conflictResult.receipt.reason, 'REVISION_CONFLICT');
    assert.equal(conflictResult.snapshot.revision, 4);

    // A colliding command identity with different content is refused.
    const collision = projectCommand(root, commandEnvelope(root, 'cmd:register-plan', 4, 'register_plan',
      { id: 'plan:search', source: { source_id: 'source:search', sha256: sha256(PLAN_DOCUMENT), anchor_id: 'document' },
        declared_lifecycle: 'draft', baseline_refs: [] }));
    assert.equal(collision.status, 1);
    assert.equal(JSON.parse(collision.stderr).code, 'IDEMPOTENCY_CONFLICT');

    // The durable store keeps the contract invariants the vendored model demands.
    const state = JSON.parse(fs.readFileSync(path.join(root, '.lazytrae/state/project.json'), 'utf8'));
    assert.equal(state.revision, 4);
    assert.equal(state.receipts.length, 4);
    assert.deepEqual(state.receipts.map(entry => entry.command.command_id),
      ['cmd:register-requirements', 'cmd:record-baseline', 'cmd:register-plan-source', 'cmd:register-plan']);
    assert.equal(requirementsHash.length, 64);

    // An external source edit is observed as changed, never silently adopted.
    fs.writeFileSync(path.join(root, 'docs', 'requirements.md'), REQUIREMENTS.replace('Original source content.', 'Edited content.'));
    const afterEdit = JSON.parse(cli(root, ['project', 'read']).stdout);
    const edited = afterEdit.snapshot.sources.find(source => source.id === 'source:requirements');
    assert.equal(edited.observation.status, 'changed');
    assert.equal(afterEdit.snapshot.plans[0].source_freshness, 'current', 'the plan binds its own registered document');
  } finally { dispose(root); }
});

test('a registered plan links to the native loop goal identity through Trae conventions', () => {
  const root = tempRoot('native-goal-map');
  try {
    registerProjectFixture(root);
    seedNativeLoop(root);
    assert.equal(cli(root, ['project', 'init', '--actor', 'local:adapter-test']).status, 0);
    const { revision } = driveAcceptedRoundTrip(root);

    // Trae's own identity source: the dashboard snapshot over the native loop.
    const dashboard = cli(root, ['dashboard', 'snapshot']);
    assert.equal(dashboard.status, 0, dashboard.stderr);
    const dashboardSnapshot = JSON.parse(dashboard.stdout).snapshot;
    assert.equal(dashboardSnapshot.project_id, projectIdOf(root));
    assert.equal(dashboardSnapshot.run_id, 'run-project-adapter');
    assert.equal(dashboardSnapshot.tasks[0].id, 'goal-1');

    // A foreign native identity cannot borrow the link; no run is invented.
    const foreign = projectCommand(root, commandEnvelope(root, 'cmd:link-foreign', revision, 'link_native_run',
      { plan_id: 'plan:search', native_project_id: `trae:${'a'.repeat(64)}`, run_id: 'run-project-adapter' }));
    assert.equal(foreign.status, 1);
    assert.equal(JSON.parse(foreign.stderr).code, 'RUN_CAPTURE_REQUIRED');

    // The inspected link maps plan -> native run under the shared Trae identity.
    const linked = projectCommand(root, commandEnvelope(root, 'cmd:link-native', revision, 'link_native_run',
      { plan_id: 'plan:search', native_project_id: dashboardSnapshot.project_id, run_id: dashboardSnapshot.run_id }));
    assert.equal(linked.status, 0, linked.stderr);
    const linkedResult = JSON.parse(linked.stdout);
    assert.equal(linkedResult.receipt.status, 'saved');
    const nativeRun = linkedResult.snapshot.plans[0].native_runs[0];
    assert.equal(nativeRun.runtime, 'LazyTrae');
    assert.equal(nativeRun.native_project_id, dashboardSnapshot.project_id);
    assert.equal(nativeRun.run_id, dashboardSnapshot.run_id);

    // The read surface carries the native goal mapping of that loop.
    const read = JSON.parse(cli(root, ['project', 'read']).stdout);
    assert.equal(read.native_loop.project_id, dashboardSnapshot.project_id);
    assert.equal(read.native_loop.run_id, dashboardSnapshot.run_id);
    assert.equal(read.native_loop.loop_state, 'active');
    assert.deepEqual(read.native_loop.goals,
      [{ id: 'goal-1', title: 'Search goal', status: 'pending', criteria: ['goal-1-c1'] }]);
    assert.equal(read.native_loop.goals[0].id, dashboardSnapshot.tasks[0].id, 'goal identity is the dashboard task identity');
    // The link is an inspection: the native loop store is byte-identical.
    const loopOnDisk = JSON.parse(fs.readFileSync(path.join(root, '.lazytrae/state/active-loop.json'), 'utf8'));
    assert.equal(loopOnDisk.revision, 1);
    assert.deepEqual(loopOnDisk.goals[0].successCriteria.map(item => item.id), ['goal-1-c1']);
  } finally { dispose(root); }
});

test('MCP project tool parity: the same command through the handler returns a byte-equal receipt', { timeout: 180000 }, () => {
  const root = tempRoot('mcp-parity');
  const packedDependency = path.join(MCP_ROOT, 'node_modules', 'lazytrae-ai');
  const packRoot = tempRoot('mcp-parity-pack');
  try {
    registerProjectFixture(root);
    const initialized = cli(root, ['project', 'init', '--actor', 'local:adapter-test']);
    assert.equal(initialized.status, 0, initialized.stderr);
    const command = commandEnvelope(root, 'cmd:parity-register', 0, 'register_source',
      { id: 'source:requirements', path: 'docs/requirements.md', role: 'requirements' });
    const viaCli = projectCommand(root, command);
    assert.equal(viaCli.status, 0, viaCli.stderr);
    const cliReceipt = JSON.parse(viaCli.stdout).receipt;
    assert.equal(cliReceipt.status, 'saved');

    // Documented local packed route: pack this repository's CLI and extract it
    // as the mcp package's version-pinned dependency (lazytrae-ai unpublished).
    const packOutput = spawnSync(npm, ['pack', '--json', '--pack-destination', packRoot],
      { cwd: CLI_ROOT, encoding: 'utf8', timeout: 120000, env: { ...process.env, npm_config_update_notifier: 'false' } });
    assert.equal(packOutput.status, 0, packOutput.stderr || packOutput.stdout);
    const archive = JSON.parse(packOutput.stdout)[0].filename;
    resources.packs.push(path.join(packRoot, archive));
    if (fs.existsSync(packedDependency)) {
      const preserved = `${packedDependency}.preserved-by-project-adapter-test`;
      fs.renameSync(packedDependency, preserved);
      resources.preservedPackedDependency = preserved;
    }
    fs.mkdirSync(packedDependency, { recursive: true });
    resources.packedDependencyInstalled = true;
    const extract = spawnSync('tar', ['-xzf', path.join(packRoot, archive), '-C', packedDependency, '--strip-components=1'],
      { encoding: 'utf8', timeout: 60000 });
    assert.equal(extract.status, 0, extract.stderr);
    const { tool, handleProject } = require('../../mcp/src/handlers-project');
    assert.equal(tool.name, 'lazytrae.project');

    // Argument boundary mirrors the dashboard handler conventions.
    assert.throws(() => handleProject(root, { action: 'reboot' }), /INVALID_PROJECT_ARGUMENTS/);
    assert.throws(() => handleProject(root, { action: 'command', command: 'inject' }), /INVALID_PROJECT_ARGUMENTS/);
    assert.throws(() => handleProject(root, { action: 'read', command: {} }), /INVALID_PROJECT_ARGUMENTS/);

    // Not-initialized inertness through the MCP route on a fresh repository.
    const freshRoot = tempRoot('mcp-parity-fresh');
    resources.roots.push(freshRoot);
    try {
      const before = inventory(freshRoot);
      const hint = handleProject(freshRoot, { action: 'read' });
      assert.equal(hint.status, 'not_initialized');
      assert.equal(hint.hint, 'PROJECT_NOT_INITIALIZED');
      assert.equal(hint.init_offer.kind, 'question');
      const commandHint = handleProject(freshRoot, { action: 'command', command });
      assert.equal(commandHint.status, 'not_initialized');
      assert.deepEqual(inventory(freshRoot), before, 'MCP project calls create nothing before init');
    } finally { dispose(freshRoot); }

    // Same command via the MCP handler: idempotent replay through the same
    // installed CLI route returns the retained receipt byte-equal.
    const viaMcp = handleProject(root, { action: 'command', command });
    assert.equal(viaMcp.receipt.status, 'saved');
    assert.equal(JSON.stringify(viaMcp.receipt), JSON.stringify(cliReceipt), 'byte-equal receipt through the MCP route');
    assert.equal(viaMcp.snapshot.revision, 1);

    const readViaMcp = handleProject(root, { action: 'read' });
    assert.equal(readViaMcp.initialized, true);
    assert.equal(readViaMcp.project_id, projectIdOf(root));
    assert.equal(readViaMcp.snapshot.revision, 1);
  } finally {
    if (resources.packedDependencyInstalled) {
      fs.rmSync(packedDependency, { recursive: true, force: true });
      resources.packedDependencyInstalled = false;
    }
    if (resources.preservedPackedDependency) {
      fs.renameSync(resources.preservedPackedDependency, packedDependency);
      resources.preservedPackedDependency = null;
    }
    dispose(packRoot);
  }
});

test('not-initialized inertness: reads, commands, the dashboard and MCP leave the repository unchanged', () => {
  const root = tempRoot('not-initialized');
  try {
    seedNativeLoop(root);
    registerProjectFixture(root);
    const before = inventory(root);
    const beforeLoop = fs.readFileSync(path.join(root, '.lazytrae/state/active-loop.json'));

    const read = cli(root, ['project', 'read']);
    assert.equal(read.status, 0, read.stderr);
    const readResult = JSON.parse(read.stdout);
    assert.equal(readResult.status, 'not_initialized');
    assert.equal(readResult.hint, 'PROJECT_NOT_INITIALIZED');
    assert.equal(readResult.init_offer.kind, 'question');

    const command = projectCommand(root, commandEnvelope(root, 'cmd:pre-init', 0, 'register_source',
      { id: 'source:requirements', path: 'docs/requirements.md', role: 'requirements' }));
    assert.equal(command.status, 0, command.stderr);
    assert.equal(JSON.parse(command.stdout).status, 'not_initialized');

    const garbage = cli(root, ['project', 'command', '--actor', 'local:adapter-test'], { input: '{not json' });
    assert.equal(garbage.status, 0, 'a pre-init repository stays inert even for malformed input');
    assert.equal(JSON.parse(garbage.stdout).status, 'not_initialized');

    // The project routes themselves create nothing: identical tree after reads,
    // typed commands and malformed input, before any dashboard traffic.
    assert.deepEqual(inventory(root), before, 'the whole fixture tree is byte-identical after pre-init project reads');
    assert.equal(fs.readFileSync(path.join(root, '.lazytrae/state/active-loop.json')).equals(beforeLoop), true);

    // Trae's not-initialized dashboard behavior is unchanged by the project
    // layer: the snapshot stays green and its only footprint is the loop
    // transaction lock namespace the dashboard itself has always created.
    const dashboard = cli(root, ['dashboard', 'snapshot']);
    assert.equal(dashboard.status, 0, dashboard.stderr);
    const dashboardSnapshot = JSON.parse(dashboard.stdout).snapshot;
    assert.equal(dashboardSnapshot.tasks[0].id, 'goal-1');
    assert.deepEqual(dashboardSnapshot.issues, []);
    assert.equal(dashboardSnapshot.queue_revision, 0);
    const afterDashboard = inventory(root);
    const allowedDashboardSideFootprint = new Set(['.lazytrae/state/transactions', '.lazytrae/state/transactions/locks']);
    for (const [relative, described] of Object.entries(afterDashboard)) {
      if (before[relative] !== undefined) {
        assert.deepEqual(before[relative], described, `dashboard-side entry changed at ${relative}`);
      } else {
        assert.equal(allowedDashboardSideFootprint.has(relative), true, `unexpected dashboard-side footprint at ${relative}`);
      }
    }

    assert.equal(fs.existsSync(path.join(root, '.lazyseries')), false, 'no registry before explicit init');
    assert.equal(fs.existsSync(path.join(root, '.lazytrae/state/project.json')), false, 'no project store before explicit init');
    assert.equal(fs.existsSync(path.join(root, '.lazytrae/state/dashboard-queue.json')), false, 'no queue store created by reads');

    // Init and project commands never touch the native loop or dashboard queue.
    const initialized = cli(root, ['project', 'init', '--actor', 'local:adapter-test']);
    assert.equal(initialized.status, 0, initialized.stderr);
    fs.writeFileSync(path.join(root, 'docs', 'requirements.md'), REQUIREMENTS);
    const after = driveAcceptedRoundTrip(root);
    assert.equal(after.revision, 4);
    assert.equal(fs.readFileSync(path.join(root, '.lazytrae/state/active-loop.json')).equals(beforeLoop), true,
      'native loop state is untouched by project commands');
    assert.equal(fs.existsSync(path.join(root, '.lazytrae/state/dashboard-queue.json')), false,
      'the project layer never creates or mutates the dashboard queue');
    const dashboardAfter = JSON.parse(cli(root, ['dashboard', 'snapshot']).stdout).snapshot;
    assert.equal(dashboardAfter.revision, dashboardSnapshot.revision);
    assert.equal(dashboardAfter.queue_revision, 0);
    assert.equal(dashboardAfter.tasks[0].execution, 'not_started');
  } finally { dispose(root); }
});

test('project command boundary rejects malformed argv, unsafe sources and missing actors without mutation', () => {
  const root = tempRoot('boundary');
  try {
    registerProjectFixture(root);
    seedNativeLoop(root);
    assert.equal(cli(root, ['project', 'init', '--actor', 'local:adapter-test']).status, 0);
    const before = JSON.parse(fs.readFileSync(path.join(root, '.lazytrae/state/project.json'), 'utf8'));

    const noActor = cli(root, ['project', 'init']);
    assert.equal(noActor.status, 1);
    assert.equal(JSON.parse(noActor.stderr).code, 'INVALID_ARGV');
    const unknownAction = cli(root, ['project', 'reboot']);
    assert.equal(unknownAction.status, 1);
    assert.equal(JSON.parse(unknownAction.stderr).code, 'INVALID_ARGV');

    const protectedStore = projectCommand(root, commandEnvelope(root, 'cmd:protected', 0, 'register_source',
      { id: 'source:state', path: '.lazytrae/state/project.json.md', role: 'requirements' }));
    assert.equal(protectedStore.status, 1);
    assert.equal(JSON.parse(protectedStore.stderr).code, 'PROTECTED_NATIVE_STORAGE');

    const registryPath = projectCommand(root, commandEnvelope(root, 'cmd:registry', 0, 'register_source',
      { id: 'source:registry', path: '.lazyseries/project.json', role: 'requirements' }));
    assert.equal(registryPath.status, 1);
    assert.equal(JSON.parse(registryPath.stderr).code, 'PROTECTED_REGISTRY_PATH');

    const outside = projectCommand(root, commandEnvelope(root, 'cmd:escape', 0, 'register_source',
      { id: 'source:escape', path: '../outside.md', role: 'requirements' }));
    assert.equal(outside.status, 1);
    assert.equal(JSON.parse(outside.stderr).code, 'UNSAFE_SOURCE_PATH');

    const nonMarkdown = projectCommand(root, commandEnvelope(root, 'cmd:txt', 0, 'register_source',
      { id: 'source:txt', path: 'docs/requirements.md.txt', role: 'requirements' }));
    assert.equal(nonMarkdown.status, 1);
    assert.equal(JSON.parse(nonMarkdown.stderr).code, 'UNSUPPORTED_SOURCE_TYPE');

    const missing = projectCommand(root, commandEnvelope(root, 'cmd:missing', 0, 'register_source',
      { id: 'source:missing', path: 'docs/absent.md', role: 'requirements' }));
    assert.equal(missing.status, 1);
    assert.equal(JSON.parse(missing.stderr).code, 'SOURCE_CAPTURE_REQUIRED');

    const malformed = cli(root, ['project', 'command', '--actor', 'local:adapter-test'], { input: '[]' });
    assert.equal(malformed.status, 1);

    const after = JSON.parse(fs.readFileSync(path.join(root, '.lazytrae/state/project.json'), 'utf8'));
    assert.deepEqual(after, before, 'rejected commands never mutate the accepted state');
  } finally { dispose(root); }
});

const EDITABLE_PLAN = '# Search plan\n\nDeliver search over the stored notes.\n\n## Section — Offline index\n\nThe index builds without a network.\n\n- [ ] Build the offline index\n- [ ] Verify query results\n\n```json\n{ "fenced": "example", "must": "stay byte-identical" }\n```\n\n## Section — Results ranking\n\nUnrelated prose stays untouched.\n';
const FENCED_LINE = '{ "fenced": "example", "must": "stay byte-identical" }';
const EDIT_TASK_TEXT = 'Build the offline index first';

// G3T-R1: the four contract-accepted non-mutating operations must answer
// their bare typed query result through the command route — never an
// untyped crash from the receipt/state envelope they do not have.
function registerEditablePlan(root) {
  fs.mkdirSync(path.join(root, 'docs', 'plans'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs', 'plans', 'search.md'), EDITABLE_PLAN);
  assert.equal(cli(root, ['project', 'init', '--actor', 'local:adapter-test']).status, 0);
  const planHash = sha256(EDITABLE_PLAN);
  const steps = [
    ['cmd:query-reg-source', 0, 'register_source', { id: 'source:plan', path: 'docs/plans/search.md', role: 'plan' }],
    ['cmd:query-reg-plan', 1, 'register_plan',
      { id: 'plan:search', source: { source_id: 'source:plan', sha256: planHash, anchor_id: 'document' },
        declared_lifecycle: 'planned', baseline_refs: [] }],
  ];
  for (const [commandId, revision, operation, payload] of steps) {
    const result = projectCommand(root, commandEnvelope(root, commandId, revision, operation, payload));
    assert.equal(result.status, 0, `${commandId} failed: ${result.stderr}`);
    assert.equal(JSON.parse(result.stdout).receipt.status, 'saved');
  }
  return planHash;
}

function queryCommands(root, revision, planHash) {
  return {
    'source.map': commandEnvelope(root, 'cmd:query-map', revision, 'source.map', { source_id: 'source:plan' }),
    'source.edit.preview': commandEnvelope(root, 'cmd:query-edit-preview', revision, 'source.edit.preview',
      { authority: 'local:adapter-test', source_id: 'source:plan', expected_sha256: planHash,
        expected_source_revision: 1, edits: [{ kind: 'set_task_text', anchor_id: 'document', item: 0, text: EDIT_TASK_TEXT }] }),
    'project.read': commandEnvelope(root, 'cmd:query-read', revision, 'project.read', {}),
    'project.change.preview': commandEnvelope(root, 'cmd:query-change-preview', revision, 'project.change.preview',
      { change: { operation: 'register_plan',
        payload: { id: 'plan:search-2', source: { source_id: 'source:plan', sha256: planHash, anchor_id: 'document' },
          declared_lifecycle: 'planned', baseline_refs: [] } } }),
  };
}

test('query operations answer typed results through the CLI command route without mutating the store', () => {
  const root = tempRoot('query-cli');
  try {
    const planHash = registerEditablePlan(root);
    const storePath = path.join(root, '.lazytrae/state/project.json');
    const storeBefore = fs.readFileSync(storePath, 'utf8');

    const map = projectCommand(root, queryCommands(root, 2, planHash)['source.map']);
    assert.equal(map.status, 0, map.stderr);
    const mapResult = JSON.parse(map.stdout);
    assert.equal(mapResult.status, 'ok');
    assert.equal(mapResult.operation, 'source.map');
    assert.equal(mapResult.revision, 2);
    assert.equal(mapResult.source_id, 'source:plan');
    assert.equal(mapResult.observation, 'current');
    assert.equal(mapResult.anchors.length, 3, 'document heading plus two section headings');
    assert.equal('receipt' in mapResult, false, 'a query result never carries a mutation receipt');
    assert.equal('snapshot' in mapResult, false);

    const preview = projectCommand(root, queryCommands(root, 2, planHash)['source.edit.preview']);
    assert.equal(preview.status, 0, preview.stderr);
    const previewResult = JSON.parse(preview.stdout);
    assert.equal(previewResult.status, 'valid');
    assert.equal(previewResult.operation, 'source.edit.preview');
    assert.equal(previewResult.current_sha256, planHash);
    assert.notEqual(previewResult.next_sha256, planHash);
    assert.equal(previewResult.patch_text.includes(EDIT_TASK_TEXT), true, 'the preview shows the patch');
    assert.deepEqual(previewResult.edits, [{ kind: 'set_task_text', anchor_id: 'document', item: 0, text: EDIT_TASK_TEXT }]);
    assert.equal('receipt' in previewResult, false);
    assert.equal('snapshot' in previewResult, false);

    const read = projectCommand(root, queryCommands(root, 2, planHash)['project.read']);
    assert.equal(read.status, 0, read.stderr);
    const readResult = JSON.parse(read.stdout);
    assert.equal(readResult.status, 'ok');
    assert.equal(readResult.operation, 'project.read');
    assert.equal(readResult.initialized, true);
    assert.equal(readResult.revision, 2);
    assert.equal(readResult.snapshot.revision, 2);
    assert.equal(readResult.snapshot.plans.length, 1);
    assert.equal('receipt' in readResult, false);

    const changePreview = projectCommand(root, queryCommands(root, 2, planHash)['project.change.preview']);
    assert.equal(changePreview.status, 0, changePreview.stderr);
    const changeResult = JSON.parse(changePreview.stdout);
    assert.equal(changeResult.status, 'valid');
    assert.equal(changeResult.operation, 'project.change.preview');
    assert.equal(changeResult.revision, 2);
    assert.equal(changeResult.next_revision, 3);
    assert.deepEqual(changeResult.changed_ids, ['plan:search-2']);
    assert.equal('receipt' in changeResult, false);
    assert.equal('snapshot' in changeResult, false);

    // Queries never mutate: the durable store is byte-identical and the
    // journaled transaction machinery holds no query journal.
    assert.equal(fs.readFileSync(storePath, 'utf8'), storeBefore, 'queries never rewrite the accepted state');
    const store = JSON.parse(storeBefore);
    assert.equal(store.revision, 2);
    assert.equal(store.receipts.length, 2);
    const journals = path.join(root, '.lazytrae/state/transactions/journals');
    assert.equal(fs.existsSync(journals) ? fs.readdirSync(journals).length : 0, 0,
      'a query leaves no transaction journal behind');
  } finally { dispose(root); }
});

test('query operations and the preview-apply composition stay typed and byte-equal through the MCP route', { timeout: 180000 }, () => {
  const root = tempRoot('query-mcp');
  const packedDependency = path.join(MCP_ROOT, 'node_modules', 'lazytrae-ai');
  const packRoot = tempRoot('query-mcp-pack');
  try {
    const planHash = registerEditablePlan(root);
    const queries = queryCommands(root, 2, planHash);

    // Documented local packed route: pack this repository's CLI and extract it
    // as the mcp package's version-pinned dependency (lazytrae-ai unpublished).
    const packOutput = spawnSync(npm, ['pack', '--json', '--pack-destination', packRoot],
      { cwd: CLI_ROOT, encoding: 'utf8', timeout: 120000, env: { ...process.env, npm_config_update_notifier: 'false' } });
    assert.equal(packOutput.status, 0, packOutput.stderr || packOutput.stdout);
    const archive = JSON.parse(packOutput.stdout)[0].filename;
    resources.packs.push(path.join(packRoot, archive));
    if (fs.existsSync(packedDependency)) {
      const preserved = `${packedDependency}.preserved-by-project-adapter-test`;
      fs.renameSync(packedDependency, preserved);
      resources.preservedPackedDependency = preserved;
    }
    fs.mkdirSync(packedDependency, { recursive: true });
    resources.packedDependencyInstalled = true;
    const extract = spawnSync('tar', ['-xzf', path.join(packRoot, archive), '-C', packedDependency, '--strip-components=1'],
      { encoding: 'utf8', timeout: 60000 });
    assert.equal(extract.status, 0, extract.stderr);
    const { handleProject } = require('../../mcp/src/handlers-project');

    // Every query op returns the same typed payload through both routes.
    for (const [operation, command] of Object.entries(queries)) {
      const viaCli = projectCommand(root, command);
      assert.equal(viaCli.status, 0, `${operation} CLI failed: ${viaCli.stderr}`);
      const viaMcp = handleProject(root, { action: 'command', command });
      assert.deepEqual(viaMcp, JSON.parse(viaCli.stdout),
        `${operation} returns a byte-equal typed result through the MCP route`);
      assert.equal('receipt' in viaMcp, false);
    }

    // T20-style composition end to end: the preview (UI-equivalent MCP route)
    // shows the patch, the apply (tool route) lands it, and the same apply
    // command through the MCP route replays byte-equal without a second write.
    const previewViaMcp = handleProject(root, { action: 'command', command: queries['source.edit.preview'] });
    assert.equal(previewViaMcp.status, 'valid');
    assert.equal(previewViaMcp.patch_text.includes(EDIT_TASK_TEXT), true);
    const documentBefore = fs.readFileSync(path.join(root, 'docs/plans/search.md'), 'utf8');
    assert.equal(documentBefore.includes('- [ ] Build the offline index\n'), true);

    const apply = projectCommand(root, commandEnvelope(root, 'cmd:query-apply', 2, 'source.edit',
      JSON.parse(JSON.stringify(queries['source.edit.preview'].payload))));
    assert.equal(apply.status, 0, apply.stderr);
    const applied = JSON.parse(apply.stdout);
    assert.equal(applied.receipt.status, 'saved');
    assert.equal(applied.receipt.operation, 'source.edit');
    assert.equal(applied.receipt.revision, 3);
    // The apply receipt snapshots before its write lands (honest 'changed');
    // the next observation of the registered source is current again.
    assert.equal(applied.snapshot.sources.find(source => source.id === 'source:plan').observation.status, 'changed');
    const mapAfterApply = handleProject(root, { action: 'command',
      command: commandEnvelope(root, 'cmd:query-map-after', 3, 'source.map', { source_id: 'source:plan' }) });
    assert.equal(mapAfterApply.status, 'ok');
    assert.equal(mapAfterApply.observation, 'current');

    const documentAfter = fs.readFileSync(path.join(root, 'docs/plans/search.md'), 'utf8');
    assert.equal(documentAfter.includes(`- [ ] ${EDIT_TASK_TEXT}`), true, 'the edit lands in the document');
    assert.equal(documentAfter.includes('- [ ] Build the offline index\n'), false, 'the old task text is gone');
    assert.equal(documentAfter.includes(FENCED_LINE), true, 'the fenced example is preserved');
    assert.equal(documentAfter.split('\n').length, documentBefore.split('\n').length,
      'a set_task_text edit splices exactly one line');
    assert.equal(documentAfter.includes('Unrelated prose stays untouched.'), true);

    const replayViaMcp = handleProject(root, { action: 'command',
      command: commandEnvelope(root, 'cmd:query-apply', 2, 'source.edit',
        JSON.parse(JSON.stringify(queries['source.edit.preview'].payload))) });
    assert.equal(replayViaMcp.receipt.status, 'saved');
    assert.equal(JSON.stringify(replayViaMcp.receipt), JSON.stringify(applied.receipt),
      'byte-equal receipt through the MCP route on idempotent replay');
    assert.equal(fs.readFileSync(path.join(root, 'docs/plans/search.md'), 'utf8'), documentAfter,
      'the replay never applies the edit twice');
  } finally {
    if (resources.packedDependencyInstalled) {
      fs.rmSync(packedDependency, { recursive: true, force: true });
      resources.packedDependencyInstalled = false;
    }
    if (resources.preservedPackedDependency) {
      fs.renameSync(resources.preservedPackedDependency, packedDependency);
      resources.preservedPackedDependency = null;
    }
    dispose(packRoot);
  }
});

// F-04: the neutral registry is shared across runtimes. A registry another
// runtime owns is foreign state: Trae init refuses typed instead of
// overwriting it, so the owning runtime keeps a working registry.
test('init refuses a neutral registry another runtime owns and leaves the owner serviceable', () => {
  const root = tempRoot('foreign-registry');
  try {
    registerProjectFixture(root);
    const registryPath = path.join(root, '.lazyseries/project.json');
    const foreign = { schema_version: 1, project_id: 'project:buddy-owned',
      repository_key: `repo:${'ab'.repeat(32)}`, runtime: 'LazyBuddy',
      created_at: '2026-10-01T00:00:00.000Z',
      sources: [{ id: 'source:requirements', role: 'requirements', path: 'docs/requirements.md' }] };
    fs.mkdirSync(path.join(root, '.lazyseries'), { recursive: true });
    fs.writeFileSync(registryPath, `${JSON.stringify(foreign)}\n`);
    const before = fs.readFileSync(registryPath);
    const refused = cli(root, ['project', 'init', '--actor', 'local:adapter-test']);
    assert.equal(refused.status, 1);
    assert.equal(JSON.parse(refused.stderr).code, 'REGISTRY_FOREIGN_RUNTIME');
    assert.equal(fs.readFileSync(registryPath).equals(before), true,
      'a refused init must leave the foreign registry byte-identical');
    const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
    assert.equal(registry.runtime, 'LazyBuddy');
    assert.equal(registry.project_id, 'project:buddy-owned');
    assert.equal(registry.sources.length, 1, 'the owning runtime source list stays stable');
    assert.equal(fs.existsSync(path.join(root, '.lazytrae/state/project.json')), false,
      'a refused init creates no Trae store');
    // Repeated refusals stay stable: no partial adoption, no flip-flopping.
    const second = cli(root, ['project', 'init', '--actor', 'local:adapter-test']);
    assert.equal(second.status, 1);
    assert.equal(JSON.parse(second.stderr).code, 'REGISTRY_FOREIGN_RUNTIME');
    assert.equal(fs.readFileSync(registryPath).equals(before), true);
    // A registry Trae itself owns still re-inits idempotently.
    const traeOwned = { ...foreign, runtime: 'LazyTrae', project_id: projectIdOf(root),
      repository_key: `repo:${sha256(fs.realpathSync(root))}` };
    fs.writeFileSync(registryPath, `${JSON.stringify(traeOwned)}\n`);
    const reinit = cli(root, ['project', 'init', '--actor', 'local:adapter-test']);
    assert.equal(reinit.status, 0, reinit.stderr);
    assert.equal(JSON.parse(reinit.stdout).initialized, true);
    assert.equal(JSON.parse(reinit.stdout).project_id, projectIdOf(root));
    assert.equal(JSON.parse(fs.readFileSync(registryPath, 'utf8')).runtime, 'LazyTrae');
    assert.equal(fs.existsSync(path.join(root, '.lazytrae/state/project.json')), true);
  } finally { dispose(root); }
});

test('host capability matrix claims no observed host adoption without a fresh current-session probe', () => {
  const { buildCapabilityMatrix } = require('../src/lib/host-capability-matrix');
  const root = tempRoot('no-adoption');
  try {
    for (const host of ['cli', 'ide', 'work']) {
      const matrix = buildCapabilityMatrix(root, host, {});
      for (const row of matrix.capabilities) {
        assert.ok(row.status !== 'host-executed' && row.status !== 'host-observed',
          `${host}/${row.capability_id} must not claim host adoption without a fresh current-session probe`);
        assert.equal(row.evidence.observed_at, null,
          `${host}/${row.capability_id} must not carry an adoption receipt timestamp`);
      }
    }
  } finally { dispose(root); }
});


test('MCP bound context discovery is read-only before and after initialization', async () => {
  const root = tempRoot('project-context');
  const { handleProject } = require('../src/mcp/handlers-project');
  const adapter = require('../src/lib/project-state');
  try {
    const before = inventory(root);
    assert.equal(handleProject(root, { action: 'project.context' }).status, 'not_initialized');
    assert.deepEqual(inventory(root), before);
    const initialized = await adapter.init(root, { actor: 'test:discovery' });
    const document = '# Delivery plan\n\nWork.\n';
    fs.writeFileSync(path.join(root, 'plan.md'), document);
    for (const [revision, operation, payload] of [
      [0, 'register_source', { id: 'source:plan', path: 'plan.md', role: 'plan' }],
      [1, 'register_plan', { id: 'plan:delivery', source: { source_id: 'source:plan', sha256: sha256(document), anchor_id: 'document' }, declared_lifecycle: 'planned', baseline_refs: [] }],
    ]) {
      const outcome = await adapter.execute(root, { schema_version: 1, command_id: `cmd:discovery-${revision}`, project_id: initialized.project_id, expected_revision: revision, operation, payload }, 'test:discovery');
      assert.equal(outcome.receipt.status, 'saved');
    }
    const accepted = inventory(root);
    const discovered = handleProject(root, { action: 'project.context' });
    assert.equal(discovered.status, 'ok');
    assert.equal(discovered.project_id, initialized.project_id);
    assert.equal(discovered.revision, 2);
    assert.deepEqual(discovered.sources, [{ id: 'source:plan', path: 'plan.md', role: 'plan', revision: 1, accepted_sha256: sha256(document) }]);
    assert.deepEqual(discovered.plans, [{ id: 'plan:delivery', title: 'Delivery plan', source_id: 'source:plan' }]);
    assert.deepEqual(inventory(root), accepted);
    assert.throws(() => handleProject(root, { action: 'project.context', command: {} }), /INVALID_PROJECT_ARGUMENTS/);
  } finally { dispose(root); }
});


test('native visualize upserts one title and refuses source drift', async () => {
  const root = tempRoot('visualize');
  const { handleVisualize } = require('../src/mcp/handlers-project');
  const adapter = require('../src/lib/project-state');
  try {
    const initialized = await adapter.init(root, { actor: 'test:visualize' });
    const document = '# Delivery plan\n\nWork.\n';
    const filename = path.join(root, 'plan.md'); fs.writeFileSync(filename, document);
    const registered = await adapter.execute(root, { schema_version: 1, command_id: 'cmd:visualize-register', project_id: initialized.project_id,
      expected_revision: 0, operation: 'register_source', payload: { id: 'source:plan', path: 'plan.md', role: 'plan' } }, 'test:visualize');
    assert.equal(registered.receipt.status, 'saved');
    const planned = await adapter.execute(root, { schema_version: 1, command_id: 'cmd:visualize-plan', project_id: initialized.project_id,
      expected_revision: 1, operation: 'register_plan', payload: { id: 'plan:visualize', source: { source_id: 'source:plan', sha256: sha256(document), anchor_id: 'document' }, declared_lifecycle: 'planned', baseline_refs: [] } }, 'test:visualize');
    assert.equal(planned.receipt.status, 'saved');
    const spec = value => ({ project_id: initialized.project_id, source_id: 'source:plan', authority: 'test:visualize',
      widget: { type: 'metrics', title: 'Coverage', items: [{ label: 'Total', value, unit: 'h' }] } });
    const first = handleVisualize(root, spec(20)).result;
    const second = handleVisualize(root, spec(24)).result;
    assert.equal(first.receipt.status, 'saved'); assert.equal(first.edit_kind, 'insert_plan_widget');
    assert.equal(second.receipt.status, 'saved'); assert.equal(second.edit_kind, 'set_plan_widget');
    assert.equal(second.source_revision, first.source_revision + 1);
    const text = fs.readFileSync(filename, 'utf8');
    assert.equal(text.match(/"title":"Coverage"/g).length, 1);
    assert.match(text, /"value":24/); assert.equal(second.accepted_sha256, sha256(text));
    fs.writeFileSync(filename, text + '\nChanged independently.\n');
    const before = inventory(root);
    assert.throws(() => handleVisualize(root, spec(30)), /SOURCE_CHANGED/);
    assert.deepEqual(inventory(root), before);
  } finally { dispose(root); }
});

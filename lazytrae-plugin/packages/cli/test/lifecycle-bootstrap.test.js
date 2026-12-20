'use strict';

const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = childProcess;
const test = require('node:test');
const {
  LifecycleError,
  bootstrapProduct,
  bootstrapRelease,
  parseOfficialSource,
  prepareBootstrapProductRoot,
  prepareProductRoot,
  promoteRelease,
  productPaths,
  quarantineEmptyProductRoot,
  stageRelease,
} = require('../src/lib/lifecycle');

const OFFICIAL = 'https://github.com/elvinzhao10/LazyTrae.git';
const FIXTURE_CONTRACTS = path.resolve(__dirname, '..', 'contracts');

function git(cwd, args) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout.trim();
}

function writeFixtureFiles(root, selfTest = "process.stdout.write('self-test-ok\\n');\n", version = '2.0.1') {
  const packageRoot = path.join(root, 'lazytrae-plugin', 'packages', 'cli');
  const contracts = path.join(packageRoot, 'contracts');
  fs.mkdirSync(path.join(packageRoot, 'bin'), { recursive: true });
  fs.mkdirSync(path.join(packageRoot, 'scripts'), { recursive: true });
  fs.mkdirSync(contracts, { recursive: true });
  fs.writeFileSync(path.join(packageRoot, 'package.json'), `${JSON.stringify({ name: 'lazytrae-ai', version })}\n`);
  fs.writeFileSync(path.join(packageRoot, 'bin', 'lazytrae.js'), "console.log('fixture-launch-ok')\n");
  fs.writeFileSync(path.join(packageRoot, 'scripts', 'lifecycle-self-test.js'), selfTest);
  for (const name of [
    'lazy-harness-lifecycle.v1.schema.json',
    'lazy-harness-lifecycle.v1.example.json',
    'lazy-harness-lifecycle.v2.schema.json',
    'lazy-harness-active.v2.schema.json',
  ]) {
    const bytes = fs.readFileSync(path.join(FIXTURE_CONTRACTS, name));
    fs.writeFileSync(path.join(contracts, name), bytes);
    fs.writeFileSync(
      path.join(contracts, `${name}.sha256`),
      `${crypto.createHash('sha256').update(bytes).digest('hex')}  ${name}\n`,
    );
  }
}

function fixture(version = '2.0.1') {
  const sandbox = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'lazytrae bootstrap '));
  const remote = path.join(sandbox, 'official fixture.git');
  const source = path.join(sandbox, 'source');
  fs.mkdirSync(source);
  git(source, ['init']);
  git(source, ['config', 'user.email', 'fixture@example.invalid']);
  git(source, ['config', 'user.name', 'Lifecycle Fixture']);
  writeFixtureFiles(source, undefined, version);
  git(source, ['add', 'lazytrae-plugin']);
  git(source, ['commit', '-m', 'fixture v1']);
  git(source, ['branch', '-M', 'main']);
  git(source, ['tag', `v${version}`]);
  git(sandbox, ['clone', '--bare', source, remote]);
  return {
    paths: prepareProductRoot({ installRoot: path.join(sandbox, 'durable root'), product: 'LazyTrae' }),
    remote,
    sandbox,
    source,
  };
}

function bootstrap(f, overrides = {}) {
  const realSpawnSync = childProcess.spawnSync;
  childProcess.spawnSync = (command, args, options) => realSpawnSync(
    command,
    args.map((arg) => arg === OFFICIAL ? f.remote : arg),
    options,
  );
  try {
    return bootstrapRelease(f.paths, {
      sourceUrl: 'https://github.com/elvinzhao10/LazyTrae/tree/main',
      ...overrides,
    });
  } finally {
    childProcess.spawnSync = realSpawnSync;
  }
}

function expectCode(action, code) {
  assert.throws(action, (error) => error instanceof LifecycleError && error.code === code);
}

function exactScaffold(root) {
  for (const directory of ['releases', 'receipts', 'staging', 'locks', 'rollback']) {
    fs.mkdirSync(path.join(root, directory), { recursive: true });
  }
}

function identity(target) {
  const stat = fs.lstatSync(target);
  return { dev: stat.dev, ino: stat.ino, mode: stat.mode, nlink: stat.nlink };
}

function treeSnapshot(root) {
  const entries = [];
  const visit = (target, relative = '') => {
    const stat = fs.lstatSync(target);
    entries.push({
      relative,
      dev: stat.dev,
      ino: stat.ino,
      mode: stat.mode,
      nlink: stat.nlink,
      sha256: stat.isFile() ? crypto.createHash('sha256').update(fs.readFileSync(target)).digest('hex') : null,
    });
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(target).sort()) visit(path.join(target, name), path.join(relative, name));
    }
  };
  visit(root);
  return entries;
}

test('parses only canonical official HTTPS source forms for the selected product', () => {
  // Given: the three documented source forms and hostile or ambiguous alternatives.
  const accepted = [
    ['https://github.com/elvinzhao10/LazyTrae', 'v2.0.1'],
    ['https://github.com/elvinzhao10/LazyTrae.git', 'v2.0.1'],
    ['https://github.com/elvinzhao10/LazyTrae/tree/release/v2.0.1', 'release/v2.0.1'],
  ];
  const rejected = [
    'http://github.com/elvinzhao10/LazyTrae',
    'https://github.com/elvinzhao10/LazyTrae/',
    'https://github.com/elvinzhao10/LazyTrae?ref=v2.0.1',
    'https://github.com/elvinzhao10/LazyTrae#readme',
    'https://user@github.com/elvinzhao10/LazyTrae',
    'https://github.com:443/elvinzhao10/LazyTrae',
    'https://github.com/elvinzhao10/LazyBuddy',
    'https://github.com/private/LazyTrae',
    'git@github.com:elvinzhao10/LazyTrae.git',
    '/tmp/LazyTrae',
    'https://github.com/elvinzhao10/LazyTrae/tree/../../main',
    'https://github.com/elvinzhao10/LazyTrae\n--upload-pack=owned',
  ];

  // When/Then: accepted forms normalize to one origin; every other form fails closed.
  for (const [input, ref] of accepted) {
    assert.deepEqual(parseOfficialSource(input, 'LazyTrae'), {
      canonicalOrigin: OFFICIAL,
      product: 'LazyTrae',
      ref,
      repository: 'elvinzhao10/LazyTrae',
    });
  }
  for (const input of rejected) expectCode(() => parseOfficialSource(input, 'LazyTrae'), 'INVALID_ORIGIN');
});

test('resolves, verifies, self-tests, and promotes a local fixture under an official identity', () => {
  // Given: a local Git transport containing the expected v1.3.4 package and contracts.
  const f = fixture();
  const expectedSha = git(f.source, ['rev-parse', 'HEAD']);

  // When: bootstrap resolves the official URL and stages from the test-only local transport.
  const result = bootstrap(f);
  fs.rmSync(f.source, { recursive: true });
  fs.rmSync(f.remote, { recursive: true });
  const launched = spawnSync(process.execPath, [f.paths.launcher], { encoding: 'utf8' });

  // Then: JSON reports the immutable identity/test and the durable release survives source deletion.
  assert.deepEqual({
    canonical_origin: result.canonical_origin,
    commit_sha: result.commit_sha,
    status: result.status,
    test_status: result.test.status,
    version: result.version,
  }, {
    canonical_origin: OFFICIAL,
    commit_sha: expectedSha,
    status: 'ready',
    test_status: 'passed',
    version: '2.0.1',
  });
  assert.equal(launched.status, 0, launched.stderr);
  assert.equal(launched.stdout.trim(), 'fixture-launch-ok');
  assert.match(result.prerequisites.git, /^git version /);
  assert.match(result.prerequisites.node, /^v\d+\./);
});

test('repo, tag, branch, and full-SHA sources resolve through Git to the same immutable commit', () => {
  // Given: one official-identity fixture exposed through every approved source form.
  const sources = [
    'https://github.com/elvinzhao10/LazyTrae',
    'https://github.com/elvinzhao10/LazyTrae/tree/v2.0.1',
    'https://github.com/elvinzhao10/LazyTrae/tree/main',
  ];

  // When/Then: each form stages the exact commit selected by Git.
  for (const sourceUrl of sources) {
    const f = fixture();
    const expectedSha = git(f.source, ['rev-parse', 'HEAD']);
    const selected = bootstrap(f, { sourceUrl });
    assert.equal(selected.commit_sha, expectedSha);
  }
  const f = fixture();
  const expectedSha = git(f.source, ['rev-parse', 'HEAD']);
  assert.equal(bootstrap(f, {
    sourceUrl: `https://github.com/elvinzhao10/LazyTrae/tree/${expectedSha}`,
  }).commit_sha, expectedSha);
});

test('same version at a different SHA requires an exact revision confirmation', () => {
  // Given: one active v1.2.2 release and a second commit at the same mutable branch.
  const f = fixture();
  const first = bootstrap(f);
  fs.appendFileSync(path.join(f.source, 'lazytrae-plugin', 'packages', 'cli', 'bin', 'lazytrae.js'), "// v2\n");
  git(f.source, ['add', 'lazytrae-plugin']);
  git(f.source, ['commit', '-m', 'fixture v2']);
  git(f.source, ['push', '--force', f.remote, 'main']);
  const secondSha = git(f.source, ['rev-parse', 'HEAD']);
  const activeBefore = fs.readFileSync(f.paths.active);

  // When: update is attempted without confirmation, then with the exact resolved SHA.
  const pending = bootstrap(f);

  // Then: the first attempt is machine-readable and non-mutating; exact confirmation promotes.
  assert.equal(pending.status, 'revision_confirmation_required');
  assert.equal(pending.required_confirmation, secondSha);
  assert.equal(pending.test.status, 'not_run');
  assert.deepEqual(fs.readFileSync(f.paths.active), activeBefore);
  const promoted = bootstrap(f, { confirmRevision: secondSha });
  assert.equal(promoted.status, 'ready');
  assert.equal(promoted.commit_sha, secondSha);
  assert.notEqual(promoted.release_id, first.release_id);
});

for (const previousVersion of ['1.3.2', '1.3.3', '2.0.0']) {
test(`v${previousVersion} upgrades to v2.0.1 while retaining the prior release`, () => {
  const f = fixture(previousVersion);
  const priorSha = git(f.source, ['rev-parse', 'HEAD']);
  const priorSource = path.join(f.sandbox, 'prior package');
  fs.cpSync(f.source, priorSource, { recursive: true, filter: source => path.basename(source) !== '.git' });
  const staged = stageRelease(f.paths, { sourceRoot: priorSource, version: previousVersion, commitSha: priorSha });
  const prior = promoteRelease(f.paths, {
    ...staged, commitSha: priorSha, entrypoint: 'lazytrae-plugin/packages/cli/bin/lazytrae.js',
    manifestRelativePath: 'lazytrae-plugin/packages/cli/package.json',
    origin: OFFICIAL, runtimePath: process.execPath, version: previousVersion,
  });
  const manifestPath = path.join(f.source, 'lazytrae-plugin/packages/cli/package.json');
  fs.writeFileSync(manifestPath, `${JSON.stringify({ name: 'lazytrae-ai', version: '2.0.1' })}\n`);
  git(f.source, ['add', 'lazytrae-plugin']);
  git(f.source, ['commit', '-m', 'fixture v2.0.1']);
  git(f.source, ['push', f.remote, 'main']);
  const upgraded = bootstrap(f);
  assert.equal(upgraded.version, '2.0.1');
  assert.notEqual(upgraded.release_id, prior.releaseId);
  assert.equal(fs.existsSync(path.join(f.paths.releases, prior.releaseId)), true);
  assert.equal(JSON.parse(fs.readFileSync(f.paths.active, 'utf8')).active_release, upgraded.release_id);
});
}


test('manifest, checksum, self-test, prerequisite, and clone failures preserve active state', async (t) => {
  for (const scenario of [
    ['missing manifest', (f) => fs.rmSync(path.join(f.source, 'lazytrae-plugin/packages/cli/package.json')), 'INVALID_MANIFEST'],
    ['bad checksum', (f) => fs.writeFileSync(path.join(f.source, 'lazytrae-plugin/packages/cli/contracts/lazy-harness-lifecycle.v1.schema.json.sha256'), `${'0'.repeat(64)}  lazy-harness-lifecycle.v1.schema.json\n`), 'CHECKSUM_MISMATCH'],
    ['misleading self-test success', (f) => fs.writeFileSync(path.join(f.source, 'lazytrae-plugin/packages/cli/scripts/lifecycle-self-test.js'), "console.log('PASS'); process.exit(7);\n"), 'SELF_TEST_FAILED'],
  ]) {
    await t.test(scenario[0], () => {
      const f = fixture();
      const first = bootstrap(f);
      fs.appendFileSync(path.join(f.source, 'README.md'), 'second revision\n');
      scenario[1](f);
      git(f.source, ['add', '.']);
      git(f.source, ['commit', '-m', scenario[0]]);
      git(f.source, ['push', '--force', f.remote, 'main']);
      const activeBefore = fs.readFileSync(f.paths.active);
      expectCode(() => bootstrap(f, { confirmRevision: git(f.source, ['rev-parse', 'HEAD']) }), scenario[2]);
      assert.deepEqual(fs.readFileSync(f.paths.active), activeBefore);
      assert.equal(JSON.parse(activeBefore).active_release, first.release_id);
      assert.deepEqual(fs.readdirSync(f.paths.staging), []);
    });
  }

  await t.test('missing Git', () => {
    const f = fixture();
    const activeBefore = fs.existsSync(f.paths.active) ? fs.readFileSync(f.paths.active) : null;
    expectCode(() => bootstrap(f, { gitPath: path.join(f.sandbox, 'missing-git') }), 'PREREQUISITE_MISSING');
    assert.equal(fs.existsSync(f.paths.active), activeBefore !== null);
  });

  await t.test('missing Node', () => {
    const f = fixture();
    expectCode(() => bootstrap(f, { runtimePath: path.join(f.sandbox, 'missing-node') }), 'PREREQUISITE_MISSING');
    assert.equal(fs.existsSync(f.paths.active), false);
  });

  await t.test('failed clone', () => {
    const f = fixture();
    fs.rmSync(f.remote, { recursive: true });
    expectCode(() => bootstrap(f), 'GIT_FAILED');
    assert.equal(fs.existsSync(f.paths.active), false);
    assert.deepEqual(fs.readdirSync(f.paths.staging), []);
  });

  for (const [name, source] of [
    ['hung self-test', 'setInterval(() => {}, 1000);\n'],
    ['interrupted self-test', "process.kill(process.pid, 'SIGTERM');\n"],
  ]) {
    await t.test(name, () => {
      const f = fixture();
      fs.writeFileSync(path.join(f.source, 'lazytrae-plugin/packages/cli/scripts/lifecycle-self-test.js'), source);
      git(f.source, ['add', '.']);
      git(f.source, ['commit', '-m', name]);
      git(f.source, ['push', '--force', f.remote, 'main']);
      expectCode(() => bootstrap(f, { timeoutMs: 1_000 }), 'SELF_TEST_FAILED');
      assert.equal(fs.existsSync(f.paths.active), false);
      assert.deepEqual(fs.readdirSync(f.paths.staging), []);
    });
  }
});

test('bootstrap authenticates the v2 receipt and active-state contracts before promotion', () => {
  // Given: an official-identity fixture whose v2 receipt contract was modified after commit.
  const f = fixture();
  fs.appendFileSync(
    path.join(f.source, 'lazytrae-plugin/packages/cli/contracts/lazy-harness-lifecycle.v2.schema.json'),
    '\n',
  );
  git(f.source, ['add', '.']);
  git(f.source, ['commit', '-m', 'tamper v2 lifecycle contract']);
  git(f.source, ['push', '--force', f.remote, 'main']);

  // When: the actual bootstrap operation stages and verifies that revision.
  // Then: v2 contract drift blocks promotion and leaves active state absent.
  expectCode(() => bootstrap(f), 'CHECKSUM_MISMATCH');
  assert.equal(fs.existsSync(f.paths.active), false);
});

test('failed fresh bootstrap leaves a reusable scaffold for a later successful bootstrap', () => {
  // Given: a fresh product root and a prerequisite failure.
  const f = fixture();
  fs.rmSync(f.paths.productRoot, { recursive: true });
  const missingGit = path.join(f.sandbox, 'missing-git');
  const realSpawnSync = childProcess.spawnSync;
  childProcess.spawnSync = (command, args, options) => realSpawnSync(
    command,
    args.map((arg) => arg === OFFICIAL ? f.remote : arg),
    options,
  );
  let laterResult;
  try {
    // When: a missing-Git failure is followed by a real bootstrap.
    expectCode(() => bootstrapProduct(f.paths, 'onboard', {
      gitPath: missingGit,
      sourceUrl: 'https://github.com/elvinzhao10/LazyTrae/tree/main',
    }), 'PREREQUISITE_MISSING');
    laterResult = bootstrapProduct(f.paths, 'onboard', {
      sourceUrl: 'https://github.com/elvinzhao10/LazyTrae/tree/main',
    });
  } finally {
    childProcess.spawnSync = realSpawnSync;
  }

  // Then: fail-closed preservation remains reusable without hidden cleanup roots.
  assert.equal(laterResult.status, 'ready');
  assert.equal(fs.existsSync(f.paths.active), true);
  assert.equal(fs.existsSync(f.paths.launcher), true);
  assert.deepEqual(fs.readdirSync(f.paths.installRoot).filter((entry) => entry.startsWith('.LazyTrae-')), []);
});

test('failed fresh bootstrap never adopts a caller replacement installed before creator ownership capture', (t) => {
  // Given: a fresh creator and a caller scaffold prepared for the exact mkdir-to-identity race window.
  const f = fixture();
  fs.rmSync(f.paths.productRoot, { recursive: true });
  const callerRoot = path.join(f.sandbox, 'caller replacement');
  exactScaffold(callerRoot);
  const callerIdentity = identity(callerRoot);
  const realMkdirSync = fs.mkdirSync;
  const realRenameSync = fs.renameSync;
  let swapped = false;
  const installReplacement = () => {
    if (fs.existsSync(f.paths.productRoot)) {
      fs.rmSync(f.paths.productRoot, { recursive: true });
    }
    realRenameSync(callerRoot, f.paths.productRoot);
    swapped = true;
  };
  t.mock.method(fs, 'mkdirSync', (target, ...args) => {
    const result = realMkdirSync(target, ...args);
    if (!swapped && target === f.paths.productRoot) installReplacement();
    return result;
  });
  t.mock.method(fs, 'renameSync', (source, target) => {
    if (!swapped && target === f.paths.productRoot
      && path.basename(source).startsWith('.LazyTrae-bootstrap-')) {
      installReplacement();
    }
    return realRenameSync(source, target);
  });

  // When: the creator captures ownership and then reaches a real prerequisite failure.
  expectCode(() => bootstrapProduct(f.paths, 'onboard', {
    gitPath: path.join(f.sandbox, 'missing-git'),
    sourceUrl: 'https://github.com/elvinzhao10/LazyTrae/tree/main',
  }), 'PREREQUISITE_MISSING');

  // Then: cleanup preserves the caller root at its installed path with the exact identity.
  assert.equal(swapped, true, 'test seam did not replace the root before ownership capture');
  assert.deepEqual(identity(f.paths.productRoot), callerIdentity);
  assert.deepEqual(
    fs.readdirSync(f.paths.installRoot).filter((entry) => entry.startsWith('.LazyTrae-')),
    [],
  );
});

test('failed fresh bootstrap never attempts to relocate a caller replacement at cleanup', (t) => {
  // Given: a fresh creator and a caller scaffold prepared for the identity-check-to-rename race window.
  const f = fixture();
  fs.rmSync(f.paths.productRoot, { recursive: true });
  const callerRoot = path.join(f.sandbox, 'caller replacement');
  exactScaffold(callerRoot);
  const callerIdentity = identity(callerRoot);
  const realRenameSync = fs.renameSync;
  let swapped = false;
  t.mock.method(fs, 'renameSync', (source, target) => {
    if (!swapped && source === f.paths.productRoot && path.basename(target).startsWith('.LazyTrae-cleanup-')) {
      swapped = true;
      fs.rmSync(source, { recursive: true });
      realRenameSync(callerRoot, source);
    }
    return realRenameSync(source, target);
  });

  // When: cleanup has approved the creator inode but the caller swaps immediately before quarantine relocation.
  expectCode(() => bootstrapProduct(f.paths, 'onboard', {
    gitPath: path.join(f.sandbox, 'missing-git'),
    sourceUrl: 'https://github.com/elvinzhao10/LazyTrae/tree/main',
  }), 'PREREQUISITE_MISSING');

  // Then: cleanup never invokes the relocation seam and leaves both roots untouched.
  assert.equal(swapped, false, 'cleanup attempted to relocate the public root');
  assert.deepEqual(identity(callerRoot), callerIdentity);
  assert.equal(fs.existsSync(f.paths.productRoot), true);
  assert.deepEqual(
    fs.readdirSync(f.paths.installRoot).filter((entry) => entry.startsWith('.LazyTrae-')),
    [],
  );
});

test('failed bootstrap preserves a caller replacement installed before creator ownership capture', (t) => {
  const f = fixture();
  fs.rmSync(f.paths.productRoot, { recursive: true });
  const caller = path.join(f.sandbox, 'capture caller');
  exactScaffold(caller);
  const callerIdentity = identity(caller);
  const realMkdtempSync = fs.mkdtempSync;
  const realMkdirSync = fs.mkdirSync;
  const realRenameSync = fs.renameSync;
  let callerTarget;
  const replace = (target) => {
    fs.rmSync(target, { recursive: true, force: true });
    realRenameSync(caller, target);
    callerTarget = target;
  };
  t.mock.method(fs, 'mkdtempSync', (...args) => {
    const created = realMkdtempSync(...args);
    if (!callerTarget && path.basename(created).startsWith('.LazyTrae-bootstrap-')) replace(created);
    return created;
  });
  t.mock.method(fs, 'mkdirSync', (target, ...args) => {
    const result = realMkdirSync(target, ...args);
    if (!callerTarget && target === f.paths.productRoot) replace(target);
    return result;
  });

  expectCode(() => bootstrapProduct(f.paths, 'onboard', {
    gitPath: path.join(f.sandbox, 'missing-git'),
    sourceUrl: 'https://github.com/elvinzhao10/LazyTrae/tree/main',
  }), 'PREREQUISITE_MISSING');

  assert.ok(callerTarget, 'test seam did not install the caller root');
  assert.deepEqual(identity(callerTarget), callerIdentity);
});

test('post-lock root replacement stops before bootstrap descendants and remains exact', (t) => {
  // Given: a creator lock and a caller tree swapped after the final preparation identity read.
  const f = fixture();
  t.after(() => fs.rmSync(f.sandbox, { recursive: true, force: true }));
  fs.rmSync(f.paths.productRoot, { recursive: true });
  const caller = path.join(f.sandbox, 'late caller');
  exactScaffold(caller);
  fs.writeFileSync(path.join(caller, 'sentinel.txt'), 'caller-owned\n');
  const expectedTree = treeSnapshot(caller);
  const realLstatSync = fs.lstatSync;
  const realRenameSync = fs.renameSync;
  const realSpawnSync = childProcess.spawnSync;
  let rootReadsAfterLock = 0;
  let replacementRootReads = 0;
  let swapped = false;
  let spawnCountAfterSwap = 0;
  t.mock.method(fs, 'lstatSync', (target, ...args) => {
    const stat = realLstatSync(target, ...args);
    if (swapped && target === f.paths.productRoot) replacementRootReads += 1;
    if (!swapped && target === f.paths.productRoot && fs.existsSync(f.paths.bootstrapLock)) {
      rootReadsAfterLock += 1;
      if (rootReadsAfterLock === 7) {
        fs.rmSync(f.paths.productRoot, { recursive: true });
        realRenameSync(caller, f.paths.productRoot);
        swapped = true;
      }
    }
    return stat;
  });
  t.mock.method(childProcess, 'spawnSync', (...args) => {
    if (swapped) spawnCountAfterSwap += 1;
    return realSpawnSync(...args);
  });

  // When: bootstrap reaches the post-lock boundary.
  let error;
  try {
    bootstrapProduct(f.paths, 'onboard', {
      gitPath: path.join(f.sandbox, 'missing-git'),
      sourceUrl: 'https://github.com/elvinzhao10/LazyTrae/tree/main',
    });
  } catch (caught) {
    error = caught;
  }

  // Then: preservation is primary, no later command runs, and the caller tree is identity-exact.
  assert.deepEqual({
    code: error && error.code,
    preservation: error && error.preservation,
    replacementRootReads,
    spawnCountAfterSwap,
    swapped,
    tree: treeSnapshot(f.paths.productRoot),
  }, {
    code: 'WORKSPACE_PRESERVED',
    preservation: {
      status: 'recovery_required',
      public_workspace: f.paths.productRoot,
      retained_artifacts: [
        { kind: 'lifecycle_lock', last_known_path: f.paths.bootstrapLock },
      ],
    },
    replacementRootReads: 1,
    spawnCountAfterSwap: 0,
    swapped: true,
    tree: expectedTree,
  });
});

test('lock-acquisition collision retains the private lock without touching replacement descendants', (t) => {
  // Given: a caller root ready to replace the creator immediately after the private lock write.
  const f = fixture();
  t.after(() => fs.rmSync(f.sandbox, { recursive: true, force: true }));
  fs.rmSync(f.paths.productRoot, { recursive: true });
  const caller = path.join(f.sandbox, 'copied lock caller');
  exactScaffold(caller);
  fs.writeFileSync(path.join(caller, 'sentinel.txt'), 'caller-owned\n');
  const realFsyncSync = fs.fsyncSync;
  const realRenameSync = fs.renameSync;
  let expectedTree;
  const descendantAccesses = [];
  let monitorDescendants = false;
  let swapped = false;
  const realLstatSync = fs.lstatSync;
  t.mock.method(fs, 'lstatSync', (target, ...args) => {
    if (monitorDescendants && typeof target === 'string' && target.startsWith(`${f.paths.productRoot}${path.sep}`)) {
      descendantAccesses.push(target);
    }
    return realLstatSync(target, ...args);
  });
  t.mock.method(fs, 'fsyncSync', (descriptor) => {
    const result = realFsyncSync(descriptor);
    if (!swapped && fs.existsSync(f.paths.bootstrapLock)) {
      fs.rmSync(f.paths.productRoot, { recursive: true });
      realRenameSync(caller, f.paths.productRoot);
      expectedTree = treeSnapshot(f.paths.productRoot);
      swapped = true;
      monitorDescendants = true;
    }
    return result;
  });

  // When: lock acquisition detects that the public root identity changed.
  let error;
  try {
    bootstrapProduct(f.paths, 'onboard', {
      gitPath: path.join(f.sandbox, 'missing-git'),
      sourceUrl: 'https://github.com/elvinzhao10/LazyTrae/tree/main',
    });
  } catch (caught) {
    error = caught;
  }

  // Then: root identity loss is recoverable and no descendant of the caller root is accessed.
  monitorDescendants = false;
  assert.deepEqual({
    code: error && error.code,
    descendantAccesses,
    preservation: error && error.preservation,
    swapped,
    tree: treeSnapshot(f.paths.productRoot),
  }, {
    code: 'WORKSPACE_PRESERVED',
    descendantAccesses: [],
    preservation: {
      status: 'recovery_required',
      public_workspace: f.paths.productRoot,
      retained_artifacts: [
        { kind: 'lifecycle_lock', last_known_path: f.paths.bootstrapLock },
      ],
    },
    swapped: true,
    tree: expectedTree,
  });
});

test('bootstrap refuses an exact-empty caller product root without changing it', (t) => {
  const sandbox = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'lazytrae empty caller '));
  t.after(() => fs.rmSync(sandbox, { recursive: true, force: true }));
  const installRoot = path.join(sandbox, 'install root');
  const paths = productPaths({ installRoot, product: 'LazyTrae' });
  fs.mkdirSync(paths.productRoot, { recursive: true });
  const before = identity(paths.productRoot);

  expectCode(() => prepareBootstrapProductRoot({ installRoot, product: 'LazyTrae', timeoutMs: 50 }), 'WORKSPACE_PRESERVED');

  assert.deepEqual(identity(paths.productRoot), before);
  assert.deepEqual(fs.readdirSync(paths.productRoot), []);
});

test('cleanup never relocates either caller when a second caller occupies the public root', (t) => {
  const sandbox = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'lazytrae two callers '));
  t.after(() => fs.rmSync(sandbox, { recursive: true, force: true }));
  const paths = productPaths({ installRoot: sandbox, product: 'LazyTrae' });
  exactScaffold(paths.productRoot);
  fs.writeFileSync(paths.lock, '{}');
  const ownership = identity(paths.productRoot);
  const callerA = path.join(sandbox, 'caller-a');
  const callerB = path.join(sandbox, 'caller-b');
  exactScaffold(callerA);
  exactScaffold(callerB);
  const callerAIdentity = identity(callerA);
  const callerBIdentity = identity(callerB);
  const realRenameSync = fs.renameSync;
  let injected = false;
  t.mock.method(fs, 'renameSync', (source, target) => {
    if (!injected && source === paths.productRoot && path.basename(target).startsWith('.LazyTrae-cleanup-')) {
      injected = true;
      fs.rmSync(source, { recursive: true });
      realRenameSync(callerA, source);
      realRenameSync(source, target);
      realRenameSync(callerB, source);
      return;
    }
    return realRenameSync(source, target);
  });

  assert.equal(quarantineEmptyProductRoot(paths, ownership), null);
  assert.equal(injected, false, 'cleanup attempted to relocate a public root');
  assert.deepEqual(identity(callerA), callerAIdentity);
  assert.deepEqual(identity(callerB), callerBIdentity);
  assert.deepEqual(identity(paths.productRoot), ownership);
  assert.deepEqual(fs.readdirSync(sandbox).filter((entry) => entry.startsWith('.LazyTrae-cleanup-')), []);
});

test('bootstrap preparation collision retry is bounded by its timeout', (t) => {
  const sandbox = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'lazytrae collision timeout '));
  t.after(() => fs.rmSync(sandbox, { recursive: true, force: true }));
  const modulePath = require.resolve('../src/lib/lifecycle');
  const program = `'use strict';
const fs = require('node:fs');
const path = require('node:path');
const realMkdirSync = fs.mkdirSync;
const realRenameSync = fs.renameSync;
const root = process.argv[1];
fs.mkdirSync = (target, ...args) => {
  if (target === path.join(root, 'LazyTrae')) { const error = new Error('collision'); error.code = 'EEXIST'; throw error; }
  return realMkdirSync(target, ...args);
};
fs.renameSync = (source, target) => {
  if (target === path.join(root, 'LazyTrae')) { const error = new Error('collision'); error.code = 'EEXIST'; throw error; }
  return realRenameSync(source, target);
};
try {
  require(${JSON.stringify(modulePath)}).prepareBootstrapProductRoot({ installRoot: root, product: 'LazyTrae', timeoutMs: 40 });
  process.exitCode = 2;
} catch (error) {
  process.stdout.write(String(error.code));
  process.exitCode = error.code === 'LOCKED' ? 0 : 3;
}`;

  const result = spawnSync(process.execPath, ['-e', program, path.join(sandbox, 'install root')], {
    encoding: 'utf8',
    timeout: 500,
  });
  assert.equal(result.status, 0, result.error ? result.error.message : result.stderr);
  assert.equal(result.stdout, 'LOCKED');
});

test('dirty source bytes, local transport bypass, and mismatched confirmations fail closed', () => {
  // Given: a committed official fixture plus uncommitted source bytes.
  const f = fixture();
  const entrypoint = path.join(f.source, 'lazytrae-plugin/packages/cli/bin/lazytrae.js');
  fs.writeFileSync(entrypoint, "console.log('dirty-untrusted')\n");

  // When: the local fixture transport is explicitly approved and bootstrapped.
  const clean = bootstrap(f);
  const installed = path.join(f.paths.releases, clean.release_id, 'lazytrae-plugin/packages/cli/bin/lazytrae.js');

  // Then: only committed bytes arrive, and bypass/confirmation ambiguity is rejected.
  assert.doesNotMatch(fs.readFileSync(installed, 'utf8'), /dirty-untrusted/);
  const bypass = fixture();
  expectCode(() => bootstrapRelease(bypass.paths, {
    sourceUrl: 'https://github.com/elvinzhao10/LazyTrae/tree/main',
    transportRemote: bypass.remote,
  }), 'INVALID_ORIGIN');
  fs.appendFileSync(path.join(bypass.source, 'README.md'), 'new revision\n');
  git(bypass.source, ['add', '.']);
  git(bypass.source, ['commit', '-m', 'new revision']);
  git(bypass.source, ['push', '--force', bypass.remote, 'main']);
  const wrong = 'f'.repeat(40);
  expectCode(() => bootstrap(bypass, { confirmRevision: wrong }), 'REVISION_CONFIRMATION_MISMATCH');
  assert.equal(fs.existsSync(bypass.paths.active), false);
});

test('exported bootstrap rejects caller-enabled local transport before Git access', () => {
  // Given: a caller-controlled local remote and a Git executable that would leave an access marker.
  const f = fixture();
  const marker = path.join(f.sandbox, 'git-accessed');
  const gitPath = path.join(f.sandbox, 'hostile-git');
  fs.writeFileSync(gitPath, `#!${process.execPath}\nrequire('node:fs').writeFileSync(${JSON.stringify(marker)}, 'accessed\\n');\n`, {
    mode: 0o755,
  });

  // When: the exported production API is called with the former fixture-bypass pair.
  expectCode(() => bootstrapRelease(f.paths, {
    allowLocalFixture: true,
    gitPath,
    sourceUrl: 'https://github.com/elvinzhao10/LazyTrae/tree/main',
    transportRemote: f.remote,
  }), 'INVALID_ORIGIN');

  // Then: the request is denied before any Git process can run.
  assert.equal(fs.existsSync(marker), false);
});

test('a mutable ref changing after resolution is rejected before package verification', () => {
  // Given: a Git shim that advances main after ls-remote resolves the old SHA.
  const f = fixture();
  fs.appendFileSync(path.join(f.source, 'README.md'), 'moved revision\n');
  git(f.source, ['add', '.']);
  git(f.source, ['commit', '-m', 'moved revision']);
  const realGit = spawnSync('which', ['git'], { encoding: 'utf8' }).stdout.trim();
  const shim = path.join(f.sandbox, 'git shim');
  fs.writeFileSync(shim, `#!${process.execPath}
const { spawnSync } = require('node:child_process');
const args = process.argv.slice(2);
const result = spawnSync(${JSON.stringify(realGit)}, args, { encoding: 'utf8' });
if (args.includes('ls-remote') && args.includes('--tags')) {
  spawnSync(${JSON.stringify(realGit)}, ['-C', ${JSON.stringify(f.source)}, 'push', '--force', ${JSON.stringify(f.remote)}, 'main']);
}
process.stdout.write(result.stdout || '');
process.stderr.write(result.stderr || '');
process.exit(result.status === null ? 1 : result.status);
`, { mode: 0o755 });

  // When/Then: the fetched commit differs from the resolved commit and no active state is written.
  expectCode(() => bootstrap(f, { gitPath: shim }), 'REVISION_CHANGED');
  assert.equal(fs.existsSync(f.paths.active), false);
  assert.deepEqual(fs.readdirSync(f.paths.staging), []);
});

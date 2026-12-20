const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { runCli } = require('./test-helpers');

test('setup and providers are noninteractive, redacted, and configure only on explicit request', () => {
  // Given: a temporary user home with an environment credential.
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lazytrae-providers-cli-'));
  const environment = { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, 'config'), CONTEXT7_API_KEY: 'SENTINEL_NEVER_PRINT_7f59' };
  try {
    // When: the real CLI setup, status, test, and explicit configure surfaces run.
    const setup = runCli(['setup', '--non-interactive', '--json'], { env: environment });
    const status = runCli(['providers', '--json'], { env: environment });
    const checked = runCli(['providers', 'test', '--json'], { env: environment });
    const configured = runCli(['providers', 'configure', '--provider', 'context7', '--credential-ref', 'env:CONTEXT7_API_KEY', '--json'], { env: environment });

    // Then: status never leaks the credential, while configure creates the private config.
    for (const result of [setup, status, checked, configured]) {
      assert.equal(result.status, 0, result.stderr);
      assert.equal(`${result.stdout}${result.stderr}`.includes('SENTINEL_NEVER_PRINT_7f59'), false);
    }
    const configPath = path.join(home, 'config', 'lazyseries', 'provider-policy.lazytrae.v1.json');
    assert.equal(fs.existsSync(configPath), true);
    assert.equal(fs.statSync(configPath).mode & 0o777, 0o600);
    assert.equal(JSON.parse(status.stdout).providers.find(provider => provider.id === 'context7').credential, 'env:CONTEXT7_API_KEY');
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

test('providers configure rejects an unknown contract provider without changing existing configuration', () => {
  // Given: an existing private provider configuration with a stable content digest.
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lazytrae-providers-cli-'));
  const environment = { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, 'config') };
  const configPath = path.join(home, 'config', 'lazyseries', 'provider-policy.lazytrae.v1.json');
  try {
    const valid = runCli(['providers', 'configure', '--provider', 'context7', '--credential-ref', 'env:CONTEXT7_API_KEY', '--json'], { env: environment });
    const before = fs.readFileSync(configPath, 'utf8');
    const beforeDigest = crypto.createHash('sha256').update(before).digest('hex');

    // When: an explicit configure request names a provider absent from the verified contract.
    const unknown = runCli(['providers', 'configure', '--provider', 'typo_provider', '--credential-ref', 'env:TEST', '--json'], { env: environment });

    // Then: the CLI returns its typed contract error and makes no configuration change.
    assert.equal(valid.status, 0, valid.stderr);
    assert.equal(unknown.status, 1);
    assert.match(unknown.stderr, /AUTOMATIC_TOOLING_UNKNOWN_PROVIDER/);
    const after = fs.readFileSync(configPath, 'utf8');
    assert.equal(after, before);
    assert.equal(crypto.createHash('sha256').update(after).digest('hex'), beforeDigest);
    assert.equal(after.includes('typo_provider'), false);
    assert.equal(`${unknown.stdout}${unknown.stderr}`.includes('env:TEST'), false);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

test('providers configure works when a Python adapter created the shared policy first', t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lazytrae-providers-cli-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const environment = { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, 'config') };
  const directory = path.join(environment.XDG_CONFIG_HOME, 'lazyseries');
  const pythonConfig = path.join(directory, 'config.yaml');
  const traeConfig = path.join(directory, 'provider-policy.lazytrae.v1.json');
  const pythonPolicy = JSON.stringify({
    schema_version: 1,
    credentials: { context7: 'env://PYTHON_FIXTURE' },
    approvals: [{ workspace: 'test', capability: 'documentation_search', provider: 'context7',
      decision: 'deny', scope: 'deny', digest: 'test' }],
  }) + '\n';
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  fs.writeFileSync(pythonConfig, pythonPolicy, { mode: 0o600 });

  const explicit = runCli(['providers', 'configure', '--provider', 'context7', '--credential-ref', 'env:TRAE_FIXTURE', '--json'], { env: environment });

  assert.equal(explicit.status, 0, explicit.stderr);
  assert.equal(fs.readFileSync(pythonConfig, 'utf8'), pythonPolicy);
  assert.equal(fs.statSync(pythonConfig).mode & 0o777, 0o600);
  assert.equal(fs.statSync(traeConfig).mode & 0o777, 0o600);
  assert.deepEqual(JSON.parse(fs.readFileSync(traeConfig, 'utf8')), {
    selection: {}, priority: ['context7'], endpoints: {}, credential_refs: { context7: 'env:TRAE_FIXTURE' },
  });
  assert.equal(explicit.stdout.includes('PYTHON_FIXTURE'), false);
  assert.equal(fs.existsSync(path.join(directory, 'approvals.json')), false);
});

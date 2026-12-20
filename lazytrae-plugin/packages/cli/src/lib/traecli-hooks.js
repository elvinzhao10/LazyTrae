'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { checkAssets, installAssets, uninstallAssets } = require('./asset-ownership');
const { safeDestination } = require('./asset-ownership-core');

function optionsFor(root) {
  const sourceRoot = path.resolve(__dirname, '../..');
  return { sourceRoot, destinationRoot: root, manifestPath: path.join(sourceRoot, 'traecli-hooks-source-manifest.v1.json'),
    receiptPath: safeDestination(root, '.lazytrae/state/cli-hooks-receipt.v1.json') };
}

function installCliHooks(root) {
  const options = optionsFor(root);
  const existing = ['hooks.json', 'lazytrae-worker.cjs'].some(name => fs.existsSync(safeDestination(root, '.trae/cli/' + name)));
  if (existing && !fs.existsSync(options.receiptPath)) {
    return 'Existing TRAE CLI hooks preserved. Merge the worker hooks manually from templates/cli-hooks to enable activity.';
  }
  fs.mkdirSync(safeDestination(root, '.lazytrae/logs'), { recursive: true, mode: 0o700 });
  const result = installAssets(options);
  if (result.preserved.length) return 'Modified TRAE CLI hooks preserved. Verify worker activity in the CLI.';
  return 'TRAE CLI worker hooks prepared in .trae/cli/hooks.json. Native trust and execution are host-controlled.';
}

function checkCliHooks(root) {
  const options = optionsFor(root);
  return fs.existsSync(options.receiptPath) ? checkAssets(options).issues : [];
}

function removeCliHooks(root) {
  const options = optionsFor(root);
  if (!fs.existsSync(options.receiptPath)) return { removed: [], preserved: [] };
  const receipt = JSON.parse(fs.readFileSync(options.receiptPath, 'utf8'));
  if (receipt.owner !== 'lazytrae-cli-hooks' || receipt.files.length !== 2 ||
    !receipt.files.every(entry => ['.trae/cli/hooks.json', '.trae/cli/lazytrae-worker.cjs'].includes(entry.path))) {
    throw new Error('Invalid TRAE CLI hook receipt');
  }
  if (receipt.files.some(entry => entry.caller_modified) || checkAssets(options).issues.some(issue => issue.includes('modified'))) {
    return { removed: [], preserved: ['.trae/cli/hooks.json', '.trae/cli/lazytrae-worker.cjs'] };
  }
  return uninstallAssets(options);
}

module.exports = { installCliHooks, checkCliHooks, removeCliHooks };

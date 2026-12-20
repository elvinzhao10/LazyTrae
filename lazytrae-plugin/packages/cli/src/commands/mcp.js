#!/usr/bin/env node

/**
 * CLI mcp command — thin wrapper that delegates to packages/mcp/.
 * This is the entry point for `lazytrae mcp`.
 */

const path = require('path');
const fs = require('fs');

function resolveMcpIndex() {
  const sourceMcp = path.resolve(__dirname, '..', '..', '..', 'mcp', 'src', 'index.js');
  if (fs.existsSync(sourceMcp)) return sourceMcp;
  return path.resolve(__dirname, '..', 'mcp', 'index.js');
}

function run(args) {
  if (args.length === 1 && ['--help', '-h'].includes(args[0])) {
    console.log('Usage: lazytrae [--root <absolute-project>] mcp [--dashboard-only] [--print-config]');
    return 0;
  }
  const flags = new Set(args);
  if (flags.size !== args.length || args.some(flag => !['--dashboard-only', '--print-config'].includes(flag))) {
    console.error('Invalid MCP options. See lazytrae mcp --help.');
    return 2;
  }
  const dashboardOnly = flags.has('--dashboard-only');
  if (flags.has('--print-config')) {
    const { detectRepoRoot } = require('../mcp/state-access');
    const { hostMcpConfiguration } = require('../lib/local-launcher');
    console.log(JSON.stringify(hostMcpConfiguration(detectRepoRoot(), { dashboardOnly }), null, 2));
    return 0;
  }
  require(resolveMcpIndex()).main({ dashboardOnly });
}

module.exports = { run, resolveMcpIndex };

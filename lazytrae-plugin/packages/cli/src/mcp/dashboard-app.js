'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { handleDashboard } = require('./handlers-dashboard');

const extension = 'io.modelcontextprotocol/ui';
const mimeType = 'text/html;profile=mcp-app';
const resource = { uri: 'ui://lazytrae/dashboard-launcher', name: 'LazyTrae dashboard launcher', mimeType };
const tool = {
  name: 'lazytrae.open_dashboard',
  description: 'Start the local dashboard and show its launcher with the protected access-key file location relative to the opened workspace. Opens no browser automatically.',
  inputSchema: { type: 'object', additionalProperties: false, properties: {
    project_only: { type: 'boolean', description: 'Use the project dashboard even when a native run exists.' },
    port: { type: 'integer' },
  } },
  _meta: { ui: { resourceUri: resource.uri } },
};

function supports(params) {
  let value = params;
  for (const key of ['capabilities', 'extensions', extension]) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    value = value[key];
  }
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && Array.isArray(value.mimeTypes) && value.mimeTypes.includes(mimeType);
}

function capabilities(enabled) {
  return enabled ? { tools: {}, resources: {}, extensions: { [extension]: { mimeTypes: [mimeType] } } } : { tools: {} };
}

function readResource() {
  return { contents: [{ uri: resource.uri, mimeType,
    text: fs.readFileSync(path.join(__dirname, 'dashboard-launcher.html'), 'utf8'),
    _meta: { ui: { csp: {}, permissions: {} } },
  }] };
}

function launcherResult(value) {
  const url = value?.url;
  const match = typeof url === 'string' && /^http:\/\/127\.0\.0\.1:([1-9][0-9]{0,4})\/?$/.exec(url);
  if (!match || match[0] !== url || Number(match[1]) > 65535) throw new Error('INVALID_DASHBOARD_URL');
  const runId = value?.identity?.runId;
  if (runId !== null && (typeof runId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(runId))) {
    throw new Error('INVALID_DASHBOARD_BINDING');
  }
  const scope = runId === null ? 'project' : 'run';
  const credentialFile = value?.credential_file;
  const locator = typeof credentialFile === 'string' && path.isAbsolute(credentialFile)
    && /\/(\.lazytrae\/dashboard\/[a-f0-9]{64}\/credential)$/.exec(credentialFile.split(path.sep).join('/'));
  if (!locator || !credentialFile.endsWith('credential')) throw new Error('INVALID_DASHBOARD_CREDENTIAL_LOCATION');
  return { content: [{ type: 'text', text: `Open the ${scope} dashboard at ${url}. Protected access-key file in the opened workspace: ${locator[1]}. Read it locally and paste the key into the dashboard Connect form; keep the key out of chat.` }],
    structuredContent: { url, scope, credential_file: locator[1] }, _meta: { ui: { resourceUri: resource.uri } } };
}

function handleOpen(root, args) {
  return launcherResult(handleDashboard(root, { ...args, action: 'start' }));
}

module.exports = { tool, resource, supports, capabilities, readResource, launcherResult, handleOpen };

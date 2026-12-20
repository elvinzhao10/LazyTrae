'use strict';
const path = require('node:path');
const { detectRepoRoot } = require('../lib/loop-store');
const { capture } = require('../lib/dashboard-snapshot');
const PROJECT = require('../lib/project-state');
const NATIVE = require('../lib/dashboard-state');
const { lifecycle } = require('../lib/dashboard-service-lifecycle');
const { DashboardError } = require('../lib/dashboard-files');

const browserRoutes = {
  desktop: {
    surface: 'tool-panel-browser',
    open: 'In an Agent task or IDE SOLO, use Tool Panel → Browser when available. From the Agent start screen, select Open TRAE IDE, then open Preview in the activity bar. Paste the returned URL into the address bar.',
    agent_handoff: 'For a same-machine TRAE desktop task with built-in Browser Use already available, open the returned URL in the built-in browser and stop at the Connect form. The user enters the access key locally. Otherwise use the manual route.',
  },
  web: {
    surface: 'system-browser',
    open: 'Open the returned URL in a browser on the machine running the dashboard.',
  },
  cli: {
    surface: 'system-browser',
    open: 'Open the returned URL in a browser on the machine running the dashboard.',
  },
};

async function dashboardBinding(root, projectOnly) {
  if (!projectOnly) {
    try {
      const { snapshot } = await capture(root);
      return { projectId: snapshot.project_id, runId: snapshot.run_id };
    } catch (error) {
      if (!['ENOENT', 'NATIVE_LOOP_REQUIRED'].includes(error.code)) throw error;
    }
  }
  const project = await PROJECT.read(root, NATIVE.projectId(root));
  if (project.initialized === false) throw new DashboardError('PROJECT_NOT_INITIALIZED');
  return { projectId: project.project_id, runId: null };
}

async function invoke(root, args) {
  const [action, ...rest] = args;
  if (action === 'snapshot' && !rest.length) return capture(root);
  if (action === 'context' && rest.length === 1) {
    const { snapshot } = await capture(root);
    const task = snapshot.tasks.find(item => item.id === rest[0]);
    if (!task) throw new DashboardError('UNKNOWN_TASK');
    return { project_id: snapshot.project_id, run_id: snapshot.run_id, revision: snapshot.revision,
      plan_revision: snapshot.plan_revision, task, host_execution: 'not-observed' };
  }
  if (action === 'execute') {
    const [goalId, criterionId, ...flags] = rest; const request = { goalId, criterionId };
    const names = { '--executor': 'executor', '--verifier': 'verifier', '--timeout': 'timeout' };
    if (!goalId || !criterionId || flags.length % 2) throw new DashboardError('INVALID_ARGV');
    for (let i = 0; i < flags.length; i += 2) {
      const key = names[flags[i]];
      if (!key || request[key] !== undefined) throw new DashboardError('INVALID_ARGV');
      request[key] = key === 'timeout' ? Number(flags[i + 1]) : flags[i + 1];
    }
    return require('../lib/dashboard-producer').execute(root, request);
  }
  if (!['start', 'open', 'status', 'stop'].includes(action)) throw new DashboardError('INVALID_ARGV');
  let projectOnly = false;
  let port;
  for (let index = 0; index < rest.length; index += 1) {
    const flag = rest[index];
    if (flag === '--project-only' && !projectOnly) projectOnly = true;
    else if (flag === '--port' && port === undefined && index + 1 < rest.length) port = Number(rest[++index]);
    else throw new DashboardError('INVALID_ARGV');
  }
  const binding = await dashboardBinding(root, projectOnly);
  const result = await lifecycle(action === 'open' ? 'start' : action, { projectRoot: root, ...binding,
    assetRoot: path.resolve(__dirname, '../../shared/dashboard/ui'), ...(port === undefined ? {} : { port }) });
  return action === 'open' ? { ...result, browser_routes: browserRoutes } : result;
}
async function run(args) {
  if (args.includes('--help') || !args.length) {
    console.log('Usage: lazytrae dashboard start|open|status|stop [--project-only] [--port N]\n       lazytrae dashboard snapshot\n       lazytrae dashboard context <goal-id>\n       lazytrae dashboard execute <goal-id> <criterion-id> --executor <script.js> --verifier <script.js> [--timeout ms]\nOpen returns the local browser URL, protected credential file path, and browser routes.');
    return 0;
  }
  try {
    const result = await invoke(detectRepoRoot(), args);
    console.log(JSON.stringify(result));
    return ['failed', 'cancelled'].includes(result.status) ? 1 : 0;
  } catch (error) {
    console.error(JSON.stringify({ status: 'rejected', code: error.code ?? error.message }));
    return 1;
  }
}
module.exports = { run, invoke };

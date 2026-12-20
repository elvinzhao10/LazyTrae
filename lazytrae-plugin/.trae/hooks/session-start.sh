#!/usr/bin/env bash
# LazyTrae v2.0.1 — SessionStart hook. Context is advisory.

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

node - "$REPO_ROOT" <<'NODE' || true
const fs = require('node:fs');
const path = require('node:path');
const repoRoot = process.argv[2];

function readState(name) {
  try { return JSON.parse(fs.readFileSync(path.join(repoRoot, '.lazytrae/state', name), 'utf8')); }
  catch { return null; }
}

const boulder = readState('boulder.json');
const work = boulder?.works && Object.hasOwn(boulder.works, boulder.active_work_id)
  ? boulder.works[boulder.active_work_id] : null;
const tasks = Array.isArray(work?.tasks) ? work.tasks : [];
const next = tasks.find(task => task?.status === 'in_progress')
  || tasks.find(task => task?.status === 'pending')
  || tasks.find(task => task?.status === 'blocked');
const activePlan = work?.plan_name || work?.active_plan || '(none)';
const currentTask = next ? next.description || '(none)' : tasks.length ? 'all tasks done' : '(none)';
const blockers = Array.isArray(work?.blockers) && work.blockers.length
  ? work.blockers.map(entry => entry?.reason || entry?.description || 'unnamed').join('; ') : '(none)';
const loop = readState('active-loop.json');
const goal = Array.isArray(loop?.goals) ? loop.goals.find(entry => entry?.status === 'in_progress') : null;
const loopGoal = goal?.title || loop?.active_goal_id || '(none)';
const iteration = goal ? goal.attempt || 1 : 0;
const line = value => String(value).replace(/[\r\n\t]/g, ' ');

console.log('[LazyTrae v2.0.1] Session started.\n');
console.log('Active plan: ' + line(activePlan));
console.log('Current task: ' + line(currentTask));
console.log('Blockers:     ' + line(blockers));
console.log('Next action:  ' + (currentTask === '(none)' ? '(none)' : 'execute task: ' + line(currentTask)));
console.log('Loop goal:    ' + line(loopGoal) + ' (iteration ' + line(iteration) + ')\n');
NODE

RECOVERY="$REPO_ROOT/.trae/hooks/context-recovery.sh"
if [ -x "$RECOVERY" ]; then
  bash "$RECOVERY" recover-if-needed 2>/dev/null || true
fi

exit 0

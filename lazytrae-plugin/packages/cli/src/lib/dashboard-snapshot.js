'use strict';
const { portable, read } = require('./dashboard-state');
const { assess, hasRequiredEvidence } = require('./dashboard-proof');
const { hash, safeRead, protectedPath, DashboardError } = require('./dashboard-files');
async function capture(root, previous, expectedRunId) {
  const { createProjector, parseContract } = await portable('projection.mjs');
  const { bindPlanRevision } = await portable('revision-compatibility.mjs');
  const { loop, input, identity } = await read(root);
  if (previous) input.previous_cursor = parseContract('cursor', previous);
  const appliesToPlan = bindPlanRevision(input);
  const latest = new Map();
  const tracked = new Set();
  for (const attempt of loop.dashboard_attempts ?? []) {
    latest.set(attempt.criterion_id, attempt);
    tracked.add(attempt.task_id);
  }
  const accepted = new Set();
  for (const goal of loop.goals) for (const criterion of goal.successCriteria) {
    if (assess(root, loop, goal, criterion, latest.get(criterion.id), identity, appliesToPlan)) accepted.add(criterion.id);
  }
  const reopened = new Set(loop.goals.filter(goal => goal.status === 'complete' && tracked.has(goal.id)
    && !hasRequiredEvidence(goal, criterion => accepted.has(criterion.id))).map(goal => goal.id));
  for (const task of input.state.tasks) if (reopened.has(task.id)) task.status = 'pending';
  const project = createProjector({ compatiblePlanRevision: (_binding, attempt) => appliesToPlan(attempt),
    completionApplies: (_proof, binding, criterion) => binding === input && accepted.has(criterion.id) });
  const snapshot = project(input);
  if (expectedRunId !== undefined && snapshot.run_id !== expectedRunId) throw new DashboardError('RUN_BINDING_MISMATCH', 409);
  const evidence = [];
  for (const task of snapshot.tasks) for (const attempt of task.attempts) for (const ref of attempt.evidence) {
    evidence.push({ ...ref, task_id: task.id, id: hash(`${input.project_id}\n${input.run_id}\n${task.id}\n${ref.path}\n${ref.sha256}`),
      ...(protectedPath(ref.path) ? { unavailable_reason: 'PROTECTED_SERVICE_ARTIFACT' } : {}) });
  }
  return { snapshot, cursor: Buffer.from(JSON.stringify(snapshot.cursor)).toString('base64url'), evidence,
    editability: { supported: true, reason: null }, queue_authority: { supported: true, reason: null } };
}
async function evidence(root, id, expectedRunId) {
  const current = await capture(root, undefined, expectedRunId);
  const ref = current.evidence.find(item => item.id === id);
  if (!ref || ref.unavailable_reason) throw new DashboardError('UNKNOWN_EVIDENCE', 404);
  const bytes = safeRead(root, ref.path);
  if (hash(bytes) !== ref.sha256) throw new DashboardError('REFERENCE_CHANGED', 409);
  return bytes;
}
module.exports = { capture, evidence };

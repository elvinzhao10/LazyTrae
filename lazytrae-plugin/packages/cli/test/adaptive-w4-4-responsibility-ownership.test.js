'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { classifyAdaptiveDecision } = require('../src/lib/adaptive-decision');
const { mapAdaptiveDecisionToSurfaces } = require('../src/lib/adaptive-mapping');

const FIXTURE_DIR = path.join(__dirname, '..', 'contracts', 'fixtures', 'v103');

function fixture(name) {
  return JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, name), 'utf8'));
}

test('W4.4 each selected fixture responsibility has one explicit owner record', () => {
  for (const name of [
    '01-direct-localized-fix.json',
    '02-assisted-cross-file-bug.json',
    '03-planned-broad-feature.json',
    '04-orchestrated-security-change.json',
    '05-orchestrated-release.json',
    '06-long-horizon-migration.json',
  ]) {
    const input = fixture(name);
    const decision = classifyAdaptiveDecision(input.request, input.context);
    assert.deepEqual(decision.ownership, input.expected_decision.ownership, input.id);
    for (const responsibility of decision.responsibilities) {
      assert.equal(
        decision.ownership.filter((entry) => entry.responsibility === responsibility).length,
        1,
        `${input.id}: ${responsibility}`,
      );
    }
  }
});

test('W4.4 routine independent deliverables select orchestration with standard verification', () => {
  const request = 'Create two short internal summaries for facilities and inventory.';
  const context = { independent_workstreams: ['facilities', 'inventory'], scope: 'bounded' };
  const decision = classifyAdaptiveDecision(request, context);
  assert.equal(decision.mode, 'orchestrated');
  assert.equal(decision.responsibilities.filter((item) => item === 'implementation').length, 1);
  assert.equal(decision.verification_level, 'standard');
  assert.equal(decision.snapshot.risk, 'standard');
  assert.equal(decision.stages.includes('review'), false);
  assert.equal(decision.ownership.find(entry => entry.stage === 'verify').ownerClass, 'implementation-owner');
  assert.deepEqual(mapAdaptiveDecisionToSurfaces(decision).workflow_surfaces, ['lazy-ulw-plan', 'lazy-start-work']);

  const explicit = classifyAdaptiveDecision('Use lazy-review-work.', context);
  const highRisk = classifyAdaptiveDecision(request, { ...context, current_risk: 'high' });
  for (const reviewed of [explicit, highRisk]) {
    assert.equal(reviewed.verification_level, 'independent');
    assert.equal(mapAdaptiveDecisionToSurfaces(reviewed).workflow_surfaces.includes('lazy-reviewer'), true);
  }
});

test('W4.4 reviewers are distinct from the implementation owner', () => {
  const decision = classifyAdaptiveDecision('Change authorization logic.', {
    risk_signals: ['security-sensitive'],
  });
  const implementation = decision.ownership.find((entry) => entry.responsibility === 'implementation');
  const reviewers = decision.ownership.filter((entry) => entry.ownerClass === 'independent-reviewer');
  assert.equal(implementation.ownerClass, 'implementation-owner');
  assert.equal(reviewers.some((entry) => entry.responsibility === 'security-review'), true);
  assert.equal(reviewers.every((entry) => entry.ownerClass !== implementation.ownerClass), true);
});

test('W4.4 dependent debug-then-fix work keeps one implementation owner', () => {
  const decision = classifyAdaptiveDecision('Fix the failing unit test.', {
    signals: { verification_failure: true },
  });
  assert.equal(decision.mode, 'direct');
  assert.equal(decision.stages.includes('debug'), true);
  assert.equal(decision.responsibilities.filter((item) => item === 'debugging').length, 1);
  assert.equal(decision.responsibilities.filter((item) => item === 'implementation').length, 1);
});

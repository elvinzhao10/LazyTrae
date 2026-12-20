'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { classifyAdaptiveDecision } = require('../src/lib/adaptive-decision');

const ASSESSMENT = 'For each site in readings.csv, calculate the peak load. Release requires a signed capacity limit. Write decisions.json with decision set to release or hold and an integer release_count. This is a local assessment with no publication, payment, or external action.';

for (const label of [
  'decision set to release or hold',
  'decision as "release" or "hold"',
  "decision is 'hold or release'",
  'decision: `hold` or `release`',
]) {
  test(`local assessment stays direct when its output declares ${label}`, () => {
    // Given
    const request = ASSESSMENT.replace('decision set to release or hold', label);
    // When
    const decision = classifyAdaptiveDecision(request);
    // Then
    assert.equal(decision.mode, 'direct');
    assert.equal(decision.verification_level, 'targeted');
    assert.equal(decision.approval_required, false);
    assert.ok(!decision.responsibilities.includes('release-review'));
  });
}

for (const request of [
  'Release requires a signed capacity limit. Write a local assessment with no publication.',
  'Write decisions.json with decision set to release or hold. Cut a production release.',
  'Write decisions.json with decision set to release or hold. Deploy the release package to production.',
  'Write decisions.json with decision set to release or hold. Change security authorization logic.',
]) {
  test(`risk remains when requested outside the local decision: ${request}`, () => {
    // Given/When
    const decision = classifyAdaptiveDecision(request);
    // Then
    assert.equal(decision.mode, 'orchestrated');
  });
}

for (const context of [
  { risk_signals: ['release'] },
  { scope_signals: ['security'] },
  { independent_workstreams: ['implementation', 'review'] },
]) {
  test(`explicit context remains authoritative: ${JSON.stringify(context)}`, () => {
    // Given/When
    const decision = classifyAdaptiveDecision(ASSESSMENT, context);
    // Then
    assert.equal(decision.mode, 'orchestrated');
  });
}

for (const action of [
  'Publish the release package to the marketplace.',
  'Push the repository changes to origin main.',
]) {
  test(`approval remains required when a local assessment also requests: ${action}`, () => {
    // Given
    const request = `${ASSESSMENT} Then ${action}`;
    // When
    const decision = classifyAdaptiveDecision(request);
    // Then
    assert.equal(decision.mode, 'orchestrated');
    assert.equal(decision.approval_required, true);
    assert.equal(decision.snapshot.approval.status, 'pending');
  });
}

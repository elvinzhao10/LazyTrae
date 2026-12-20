---
name: lazy-debugging
description: "Systematic debugging workflow. Use when something doesn't work and you need to find out why. Triggers: debug, fix bug, not working, error, failing, crash, broken, investigate."
---

# Debugging

Reproduce the symptom through its normal entry point. Capture the input,
environment, expected behavior, and first observable divergence. Reduce
the scenario while it still fails. When a direct observation is blocked,
state which evidence is available and what it establishes.

## Diagnose

- Start with a falsifiable explanation. Compare the smallest useful inputs,
  outputs, logs, or state across the suspected boundary. Consider a different
  plausible cause when the same observation could fit either explanation.
- For a localized issue, investigate directly. Split distinct evidence sources
  when independent work can finish sooner. Give each worker the reproduction,
  scope, distinguishing observation, and artifact destination. Use
  [the collaboration skill](../lazy-collaborate/SKILL.md) for native handoffs
  and larger splits.
- If evidence conflicts or stops improving, ask one independent reviewer for
  a deciding check. Add reviewers only when each can investigate a distinct
  unresolved question. Use the next observation to confirm the mechanism.

## Fix and verify

Repair the narrowest boundary that explains the symptom. Reuse an existing
test or real reproduction before and after the fix. Add a regression test
when existing coverage would miss the failure or the repository requires it.
Check the observed outcome and any affected state. Expand verification when
the risk, changed boundary, failed result, or project requires it. Keep any
explicit independent review or acceptance gate.

Record temporary instrumentation, fixtures, and running processes that this
task creates. Remove only those resources or changes and confirm they stopped
when applicable. Preserve existing edits and evidence needed by the caller.
Report the observed cause, change, and focused verification result. Surface
a concrete blocker when evidence or authorization cannot be obtained.

## Native route

In TRAE Desktop, use the built-in Agent for configured subagents. In the Agent window, independent tasks can own separate outcomes. Use Worktree only when isolated Git edits are needed. In TRAE CLI, use the dispatch tools exposed by the active session.

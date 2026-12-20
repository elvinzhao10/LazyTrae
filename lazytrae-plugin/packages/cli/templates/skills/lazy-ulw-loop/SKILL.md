---
name: lazy-ulw-loop
description: "Run durable goals in TRAE with checkpointed evidence. Use for an explicit ulw-loop, ultrawork, or long-running delivery request."
---

# Durable execution loop

Start with `ULTRAWORK MODE ENABLED!`. Restate the outcome and its observable
acceptance criteria. Keep the current goal and evidence references in the
existing loop. On resume, inspect the current goal, recent transitions, and
unresolved prerequisites. Reuse accepted results whose inputs still match.

## Run the work

- Size work by uncertainty, dependencies, risk, and the requested outcome.
  Proceed directly on clear tasks. Plan unresolved decisions before performing
  dependent changes. Honor required workflows and approvals.
- Keep a short checkpoint with the active outcomes, changed decisions,
  blockers, and links to evidence. Use the native task view where available.
  Update it when a result, dependency, or status changes.
- Run independent tools together. Use the native scheduler and
  `lazy-collaborate` when several independently checkable outcomes justify
  delegation. Set shared worker, time and depth limits. Give each worker
  distinct ownership and relevant source references. Accept results as they
  arrive and start the work that they unblock.
- Built-in TRAE Agent can use project subagents with isolated context. The
  lead owns integration and relays handoffs when workers lack a native
  peer channel. On a flat host, a worker proposes additional branches and
  the lead dispatches them within the same budget. Match tools and model
  options to the running host rather than assuming agent capabilities.
- If a criterion fails, focus on the affected work and its consumers.
  When a dependency or input changes, recheck the results it can affect.
  Retain valid evidence for the rest. Escalate unresolved blockers when
  user input, approval, or an external change is needed.

## Evidence and completion

Use the real entry point when the criterion concerns behavior. Choose a
focused check that fits the output: a behavioral test, unit and tolerance
check, source citation, document render, reconciled totals, or confirmed
operational state. Capture failing-first evidence when diagnosing a
reproducible regression or when the selected workflow requires it. The owner
can verify routine work. Use independent review for a material risk or
unresolved ambiguity, or when the user, workflow, project or completion
contract requires it. Batch related review questions and reuse current
evidence. Close test-owned apps, sessions and services.

For a LazyTrae-managed loop, use the local launcher with these `loop`
subcommands. Use `loop --help` for supported arguments.

- `status` and `criteria GOAL` read the current goal.
- `create-goals --brief TEXT_OR_FILE --goal-id ID --criterion-id ID` creates a
  new goal. `complete-goals` starts or resumes the next pending goal.
- `record-evidence GOAL CRITERION ARTIFACT` records the observed result.
  Use `--status fail|blocked --reason TEXT` when applicable.
- `steer` records a supported change to the pending work.
- `checkpoint --quality-gate-json FILE` accepts the required quality gate
  through the existing loop validator. Use the current evidence and honor
  each lane required by that checkpoint. The loop checkpoint does not confer
  separate release or completion authority.

Close when the requested outcomes meet their criteria, the selected gate
accepts them, and cleanup is done. Summarize the outcomes, changed decisions,
evidence links, and anything still open.

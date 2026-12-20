# Tracked and orchestrated plan execution

This procedure applies after the entry skill selects the tracked or orchestrated route.

Execute or resume an approved plan with durable progress and evidence. Choose
how to deliver each ready outcome based on the plan, assigned role, and host.

## Required Context to Inspect

- The approved plan file at `.lazytrae/plans/<slug>.md`.
- The Boulder state file at `.lazytrae/state/boulder.json` (if resuming).
- The project's AGENTS.md and `.trae/rules/lazytrae.md`.
- The evidence ledger at `.lazytrae/logs/start-work-ledger.jsonl` (if resuming).
- Git branch and owned-path state for work that depends on a repository.
  For other work, use the current document, dataset, or artifact revision.

## Step-by-Step Procedure

For an explicit swarm or a plan milestone with peer dependencies, load the `lazy-collaborate` skill for dispatch and handoffs. Keep the active plan's completion authority.

### Phase 1: Select the Plan

1. Read `.lazytrae/state/boulder.json` if it exists.
2. List plan files under `.lazytrae/plans/`.
3. If a plan name was provided, select the matching plan.
4. If exactly one active or paused Boulder work exists for this session, resume it.
5. If exactly one plan exists, select it.
6. If multiple plans, ask one focused selection question.
7. **No-plan bootstrap**: If no selectable plan exists, invoke `ulw-plan` to create one first.

### Phase 2: Create or Update Boulder State

Create the Boulder entry before tracked work starts. On resume, reuse the
entry and its evidence. Preserve other entries in `.lazytrae/state/boulder.json`.
For a new file, use this shape:

```json
{
  "schema_version": 2,
  "active_work_id": "<work-id>",
  "works": {
    "<work-id>": {
      "work_id": "<work-id>",
      "active_plan": ".lazytrae/plans/<plan-name>.md",
      "plan_name": "<plan-name>",
      "session_ids": ["trae:<session_id>"],
      "status": "active",
      "worktree_path": null
    }
  }
}
```

### Phase 3: Execute Ready Work

1. Read the active plan. Follow its dependency order. When the plan identifies
   independent ready tasks with distinct write ownership, dispatch them together
   and keep a single writer for the plan and progress state.
2. Work directly on a narrow task when your role and plan permit it. Use
   parallel tools for independent reads, and native workers for distinct outcomes
   when they can finish sooner or need independent judgment. Keep any acceptance
   decision assigned to an independent reviewer with that reviewer. A dedicated
   orchestrator still follows its role's delegation rules. If required native
   dispatch is unavailable, record the blocked scope and continue independent
   authorized work.
3. For parallel work, load `lazy-collaborate`. Use the built-in Agent for project
   subagents. Use separate Agent-window tasks for independent outcomes and
   Worktree for isolated Git changes. The lead relays accepted prerequisites
   and proposed child work when the host exposes only flat dispatch.
4. Capture the applicable input revision and owned paths or artifacts. Convert
   safe plan checks to argv, validate them once, and record `commandValidation`.
   Reject shell operators, mutating Git/dependency commands, remote actions,
   and approval-gated commands.
5. Share only the task delta, relevant references, acceptance criteria, and
   evidence destination. Record the result with task ID, input revision, and
   artifact references. Release dependent work when its prerequisite passes
   acceptance. After a revision, resume only affected tasks and joins.

### Phase 4: Verify and Record Evidence

Select the smallest check that demonstrates each criterion. Reuse current
evidence and combine checks covering the same behavior:

1. **Plan reread**: Confirm the checkbox and acceptance criteria.
2. **Automated verification:** Run an applicable check named by the plan or verification tier.
3. **Surface evidence:** Capture a real entrypoint result for runtime criteria and a before/after observation for stateful criteria. Inspect the artifact for static criteria.
4. **Regression checks:** Probe applicable edge cases when required by the verification tier, risk, or a failed or disputed result.
5. **Cleanup:** Close task-owned apps and stop temporary services once no ready
   or dependent work needs them. Record any leftovers.

Record the accepted checks and artifact references in
`.lazytrae/evidence/<work-id>/<task-id>.verification.md`, tied to the current
task, revision, and criteria. Capture full HEAD for a Git-bound task. Reuse
that receipt in the ledger. Update the run digest when ownership, blockers,
or accepted scope changes in a way the next worker needs to know. Wait for
native completion events and confirm retained evidence before retrying.

Check prerequisites only for work that needs them. If a command or host fails, reuse known-good setup and narrow the next check to the affected boundary. Pass the run digest by reference. Read an owned artifact before editing and refresh it after a concurrent change.

Before marking a task done, reconcile the applicable revision, owned scope,
plan checkboxes and Boulder state. Confirm every applicable fold-forward ID
has a landed artifact or an explicit blocker, and obtain any required owner
decision. If the task was split, update its IDs, dependencies, ownership, and
baseline revision before dispatch. Correct a ledger entry by appending a
superseding event that names its ID.

Append evidence to `.lazytrae/logs/start-work-ledger.jsonl`.

### Phase 5: Mark Progress

Only after verification passes:
1. Edit the plan checkbox from `- [ ]` to `- [x]`.
2. Re-read the plan and confirm the remaining count decreased.
3. Append a `task-completed` ledger entry.
4. Continue with the next checkbox. Do NOT ask whether to continue.

### Completion

When all top-level checkboxes are complete:
1. Run the plan's final verification commands.
2. Run the **Global Review and Debugging Gate** once when required by the plan or verification tier. Reuse current PASS evidence and rerun only the affected lanes. Investigate unresolved runtime failures with targeted checks.
3. Remove or mark the Boulder work as completed.
4. Print an `ORCHESTRATION COMPLETE` block.

## Allowed Edits

- Write to `.lazytrae/state/boulder.json`, `.lazytrae/logs/start-work-ledger.jsonl`.
- Edit authorized plan progress and ownership.
- Create evidence files under `.lazytrae/evidence/`.
- Read project files, run verification commands.
- Implement assigned work within the approved scope when your role permits it.

## Forbidden Behavior

- No `--dry-run` as completion evidence.
- Runtime criteria require a public or installed entrypoint result. Static criteria can use direct artifact inspection.
- Complete the regression checks required by the selected scope before marking the task done.
- Mark completion only after any required review and debugging checks pass.
- Keep one writer for progress updates and accept each task against its own criteria.

## Verification tiers (v1.3.0)

Scale verification to the changed boundary and risk — never to test/file/plan
counts, agent counts, or a request merely called "complex". Select ONE tier per
changed boundary (see `src/lib/verification-tiers.js` and the shared LazySeries
contract):

- **V0 inspect** — docs, metadata, formatting, inert fixtures. Syntax/schema/static checks only when applicable; no new test by default.
- **V1 focused** — localized reversible behavior. The smallest existing test or direct user-surface scenario for the changed boundary.
- **V2 integrated** — cross-module, state, parser, migration, lifecycle, or host-routing. Focused checks plus one real consumer/integration scenario.
- **V3 comprehensive** — security/trust boundaries, release packaging, shared contract/schema changes, broad infra, or an unexplained focused failure. The comprehensive gate, once, normally in protected CI.

Rules:
- **Select once.** After choosing a tier for a boundary, run its check once. Do not rerun an already-green command against the same tree, environment, and inputs just to produce another artifact or satisfy another agent role.
- **Reuse green receipts.** A green verification receipt (tier, argv/surface, covered behavior, tree/revision, environment fingerprint, result, artifact ref) is reusable while its declared inputs and covered behavior are unchanged. Store one receipt; reference it from ledgers rather than copying output into multiple ledgers.
- **Reviewers inspect, do not rerun.** Verifier/reviewer/gate agents inspect the diff and existing evidence first; rerun only a missing, stale, contradictory, failed, or untrusted check. A code change invalidates only checks whose declared inputs or covered behavior changed.
- **A failed focused check does not cascade.** Diagnose the failure; rerun only the failed check, then any directly affected integration check. Do NOT trigger the full V2/V3 suite.
- **One comprehensive gate.** Run V3 once after the final relevant change, preferably in protected CI. Do not duplicate it locally when protected CI will run it on the exact commit.

## Failure Handling

- If a subagent fails: investigate the failure, record the reason, respawn with narrowed scope.
- If verification fails: diagnose the specific failure, fix, rerun verification.
- Record blocked tasks in Boulder and keep ready work moving. Pause when remaining work needs user action or an external prerequisite.
- After 2 identical failed attempts: surface what was tried and ask.

## Output Format

```
ORCHESTRATION COMPLETE

Plan: .lazytrae/plans/<plan-name>.md
Tasks completed: {N}/{N}
Verification: PASS
Global Review Gate: {PASS or not required}
Cleanup: DONE

Evidence:
  - .lazytrae/evidence/verifier.md
  - .lazytrae/evidence/reviewer.md
```

## Handoff Target

After `ORCHESTRATION COMPLETE`, the work is done. If the plan is part of a larger loop, hand off to `ulw-loop` for the next iteration. If finished, produce a handoff summary with `handoff`.

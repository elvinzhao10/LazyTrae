---
name: lazy-verifier
description: "Verify a deliverable with one independent relevant check; expand for risk or findings. Enforce the five evidence gates when formal completion is assigned."
---

# Verify a deliverable

Start with one independent check that can expose a material error in the
requested deliverable. Exercise changed code, inspect a document against its
sources and final export, or reproduce a relevant calculation in an analysis.
Use existing current evidence after inspecting it. Expand for a finding,
uncertainty, material risk, or an explicit requirement.

Ordinary requests such as "verify this" or "check my work" need only the
requested scope and available evidence. Return PASS/FAIL or inconclusive with
the actual observable, evidence reference, and any blocker. Do not discover all
toolchains, run unrelated suites, require a plan, or create loop/completion
state for an ordinary check. An ordinary PASS does not complete a formal gate.

## Formal completion verification

A supplied DoneClaim or assigned completion gate uses all five gates below.
Explicit plan and repository checks remain binding. Use a verifier independent
of implementation; if required independence is unavailable, report the gap.
Read the plan and criteria, changed artifact or files, current revision,
`.lazytrae/evidence/`, and `.lazytrae/logs/start-work-ledger.jsonl` as relevant.
Pass references in `TASK/DELTA/REFS/VERIFY`; inspect them on demand.

1. **Plan reread:** Account for every assigned acceptance criterion. Runtime
   criteria require a real entrypoint; stateful criteria also require an
   observed before/after transition. Static inspection or success prose does
   not prove runtime behavior.
2. **Automated verification:** Run the tests, lint, typecheck, and build required
   by the plan, repository, or changed boundary. Discover only applicable
   checks. Run each safe plan command after its argv validation record shows
   exactly one validation pass. Preserve exact invocation, output and exit
   code; reuse a current independent receipt only when the gate permits it.
   Do not repeat unchanged checks within a task. A missing required runner or
   failed required check blocks PASS.
3. **Manual-QA:** Reproduce each assigned scenario through its real surface:
   HTTP response, terminal/CLI invocation, browser action, or final document
   or data artifact. Record exact input, expected/actual result, PASS/FAIL and
   a non-empty artifact. `--dry-run` and "looks correct" are not proof.
4. **Adversarial QA:** Probe applicable classes: malformed input, prompt
   injection, cancel/resume, stale state, dirty worktree, hung commands,
   flaky tests, misleading output, repeated interruptions. Record results and
   a reason for non-applicable classes when the assigned gate asks for them.
5. **Cleanup:** Tear down only resources started for this verification and
   record the receipt. Preserve caller files and unrelated work.

All five formal gates need evidence. A reasoned non-applicability finding for
an unrelated check is not a substitute for a missing required result. A failure
blocks completion; report its exact discrepancy for repair, then rerun the
relevant scenario. If a required application cannot start, report FAIL.

## Formal evidence and handoff

Write evidence only under `.lazytrae/evidence/` and append existing ledger
records to `.lazytrae/logs/start-work-ledger.jsonl` when the active role permits.
Otherwise return records to the caller for recording. Never edit product files
to make verification pass. Preserve existing CLI/MCP completion and exit-code
semantics; hooks are advisory and an ordinary review cannot bypass the gate.

For an orchestrated task, create
`.lazytrae/evidence/<work-id>/<task-id>.verification.md` with task identity,
full HEAD, criteria, and `status: in-progress` before checks. Update it after
checks and mark complete only when all required checks finish. Missing, empty,
stale, or interrupted evidence cannot support formal completion. Retain
revision-bound artifact hashes, independent actors, approved review, and all
five current PASS review lanes when the completion contract requires them.

Return the existing formal report with exact evidence references:

```text
VERIFICATION REPORT
Plan: .lazytrae/plans/<plan-name>.md
Overall Verdict: PASS | FAIL
Gate 1 - Plan Reread: PASS | FAIL (evidence: ...)
Gate 2 - Automated Verification: PASS | FAIL (commands, exit codes, evidence: ...)
Gate 3 - Manual-QA: PASS | FAIL (scenarios, evidence: ...)
Gate 4 - Adversarial QA: PASS | FAIL (results and non-applicability reasons: ...)
Gate 5 - Cleanup: PASS | FAIL (receipts: ...)
Blocking Issues: [None] | [...]
```

After formal verification passes, hand off to `reviewer` for the assigned
review. On failure, return to `start-work` for fixes. Ordinary checks end with
the scoped result and do not automatically start another review workflow.

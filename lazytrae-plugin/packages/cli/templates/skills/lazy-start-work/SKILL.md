---
name: lazy-start-work
description: "Execute or resume an approved work plan using the lightest route that preserves its verification and approval requirements."
---

# Start work

Open the approved plan and the applicable project instructions. Select an
explicitly named plan first, otherwise resume the relevant active plan or
select the single eligible plan in `.lazytrae/plans/`. Resolve ambiguity before
editing. Use the tracked procedure for no-plan bootstrap and wait for
approval of the resulting plan. A plan request alone authorizes planning.

Use the first applicable route:

1. **Selected native workflow.** Carry the plan criteria into the current
   native workflow or team. Load `lazy-collaborate` for host-specific dispatch,
   handoffs, and cleanup. Continue in that run and preserve any linked plan
   acceptance requirements.
2. **Tracked or orchestrated plan.** Read [the tracked procedure](references/orchestrated.md)
   before dispatch or changes. Use it for existing work in `.lazytrae/state/boulder.json` and linked evidence,
   a registered dashboard plan, a dedicated orchestrator role, an explicit
   orchestration or worktree request, required independent acceptance, or
   integrated and higher-risk changes.
   Preserve the current run, role, evidence identities, review and approval
   rules. Tracking alone allows direct work when the role and plan permit it.
   Reuse matching verification evidence. A routing suggestion does
   not establish native dispatch or host readiness.
3. **Direct plan.** Use this for a newly approved, untracked plan with safe,
   localized or static work, clear ownership, and focused verification.
   Execute in dependency order as the ordinary agent when its role permits
   the work. Parallelize independent reads where useful. Use the plan and its
   existing artifacts for progress, without creating a second run.

When a visual helps the user decide or track change, use the linked dashboard
plan as a canvas. Show tradeoffs in a decision, compare metrics with units in
a table, put dated milestones on a timeline, or diagram dependencies with a
workflow. Link registered sources as evidence and show verified progress in
a checklist. Use the native visualization tool to save one titled widget through the registered plan when available.
Read the package’s `shared/dashboard/VISUALIZATIONS.md` only when authoring
widgets. If unavailable, use a short Markdown summary.

For direct work, check each criterion using the smallest applicable existing
check. Inspect static outputs, run the actual entry point for runtime behavior,
and capture before/after state for state changes. Reuse still-current evidence
and combine checks that prove the same outcome. Report the result and artifact
for each criterion. Update authorized plan progress only after the check passes.
Keep unresolved criteria open and clean up task-owned resources. If the work
crosses into integration, higher risk, or independent acceptance, use the
tracked procedure for the remaining work and carry forward valid evidence.

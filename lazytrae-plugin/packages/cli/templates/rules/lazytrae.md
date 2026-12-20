# LazyTrae Project Rules

Read applicable repository instructions and the source material needed for the task.
Choose direct work, planning, or collaboration by uncertainty, risk, dependencies,
and acceptance requirements. Clear, reversible work can proceed directly.
Use the planning workflow when requested or when unresolved design choices need
agreement. Follow the approved plan, required approvals, and selected review gates.

Batch independent work with distinct ownership and verifiable outputs. Keep
dependent or overlapping changes in order. Use `lazy-collaborate` for larger
splits and peer handoffs. TRAE Desktop's built-in Agent can dispatch subagents
with independent context. Use the tools surfaced by the current session and
keep the lead responsible for dependency handoffs and integration.

Verify each outcome with the cheapest faithful check. Reuse current evidence
while its inputs, artifact and scope match. Recheck changed dependencies and
expand verification for new risk, failures, or required milestones. Record
unresolved issues and close resources opened for testing.

When a workflow uses persistent state, keep plans in `.lazytrae/plans/`, loop
state in `.lazytrae/state/`, and evidence in `.lazytrae/evidence/`. Update project
documentation when the accepted change makes it stale.

If asked to commit, use atomic Conventional Commits, stage only owned changes,
and retain hooks. Use semantic versioning for releases.

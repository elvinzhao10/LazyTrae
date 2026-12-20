---
name: lazy-collaborate
description: "Coordinate a swarm on work that splits into independent deliverables. Use for explicit team or swarm requests and cross-dependent parallel work that benefits from worker handoffs."
---

# Collaborate on parallel work

Choose direct work, parallel tools, a small split, or a native team/workflow
based on ready outcomes, dependency depth, shared writes, and overhead. Honor
the requested workflow. Give workers the outcome, owned scope, dependencies,
relevant references, and the smallest check that proves their result. Let
them choose methods and repair within scope. Isolate overlapping writes.

1. **Size and refill the team.** Start independent outcomes together and
   expand when distinct work is ready. Group short related checks with an
   owner who has the context. Prioritize prerequisites. On hosts that release
   results only at batch end, keep fast prerequisites out of slow unrelated
   batches. Refill freed slots, split newly independent work, or reduce
   delegation when integration costs dominate.
2. **Delegate within one budget.** Share active-worker, total-spawn, time,
   and depth limits. A branch can work locally or delegate distinct child
   outcomes where the host permits it. The branch owns its join. On flat
   hosts, propose child work for the lead to dispatch. Use host controls
   for scheduling and avoid shell-launching agents to simulate nesting.
3. **Send handoffs to the affected owner.** Use native peer messages when
   exposed to the sender and lead relays otherwise. Peer messaging and
   nesting are separate capabilities. Address the actual consumer once.
   Use its result or artifact as receipt; retry only a missing or rejected
   handoff after native settlement. Share decision-changing updates in this form:

   ```text
   REF: brief.md@v3, scope section
   STATE: region A confirmed, region B unresolved
   NEXT: update the summary for region A
   ```

   Include decision-changing constraints. The lead can join accepted values
   directly when synthesis is trivial. Delegate substantial dependent work;
   pass accepted inputs with literal source IDs and locations; reread only missing or disputed facts.
   Confirm the previous writer stopped before transferring ownership.
4. **Accept current results.** Check artifact identity, input revisions,
   scope, and the focused check and result before releasing dependents.
   Record changing owners, results, and unresolved issues in the existing
   plan or board. On revision, mark only affected consumers and joins stale.
   Resume their owners with the changed inputs and retain independent
   accepted results. A late result for an old revision stays stale.
   For a linked dashboard plan, give one authorized writer the changed
   facts and evidence references. Refresh the user-visible canvas when a
   decision, dependency or verified result changes. Use the native visualization
   tool for a single titled widget when exposed; its saved receipt is sufficient.
5. **Check what matters.** Match the check to the output: behavior for code,
   units and tolerances for engineering, source support for research, brief
   and rendering for writing, totals and unmatched IDs for reconciliation,
   or state and handoff for operations. For calculations or builds, include a boundary case derived from the brief, independent of the implementation. Record provenance. Add
   wider checks when required by the project, a disputed fact, a failure,
   material risk, or a release milestone. Give each routine result one
   useful acceptance check without assigning an automatic reviewer.
6. **Close or resume cleanly.** Stop dispatch at acceptance or the shared
   limit and report outstanding work. Wait on native events; a timeout,
   acknowledgment, or appearing file does not establish completion.
   After restart verify retained results and native worker state before
   retrying side effects. Close task-owned workers, sessions, and apps.

## Native route

Use the unified TRAE Desktop built-in Agent for local project subagents. It can discover configured, permission-limited Markdown roles and return their results to the primary Agent; use the built-in Search when read-only context is enough. The lead releases prerequisites, relays handoffs and schedules additional independent scopes. Treat workers as leaves unless this session explicitly exposes deeper delegation. In Agent mode use native parallel tasks for independent outcomes and Worktree tasks only for changes needing separate branches. Respect plan confirmation and the selected host permissions; use native task stop controls and wait for settlement.

For CLI sessions, discover actual collaboration tools from the signed-in runtime. If absent or unavailable, keep direct work and accepted artifacts under the lead. Current CLI ACP can stream task/tool state and client-side `session/cancel` ends a prompt with `cancelled`; `session/close` unloads an owned session without deleting history. Do not infer peer messaging or worker-level cancellation from session controls. Preserve results before resuming. Hosted account-gated routes remain compatibility-only until a native authenticated session demonstrates them.

If the user selects CN Agent Team and the signed-in app offers it, give the Team Assistant a clear outcome, approved input references, and acceptance criteria. Agent Flow supports reusable cloud handoffs; use only existing permitted flows and honor confirmation nodes. Keep local artifacts and loopback dashboard on the local workspace route.

[TRAE built-in Agent](https://docs.trae.cn/ide_built-in-agent) · [Subagents](https://docs.trae.cn/ide_subagents) · [ACP](https://docs.trae.cn/cli_agent-client-protocol) · [Agent Team](https://docs.trae.cn/ide_agent-team)

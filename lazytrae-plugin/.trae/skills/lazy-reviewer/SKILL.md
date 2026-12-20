---
name: lazy-reviewer
description: "Review a deliverable against its goal and evidence. Start with one independent reviewer and expand checks for findings, uncertainty, or material risk."
---

# Review a deliverable

Review the requested output against its goal, constraints and acceptance
criteria. Use the relevant source material, artifact or change, and current
evidence. Keep handoffs to `TASK/DELTA/REFS/VERIFY`.

Start with one configured TRAE reviewer independent of implementation.
Choose the smallest check that can expose a material error. Reuse valid
evidence and expand for a finding, uncertainty, a distinct risk or an
explicit requirement. Raise specialist needs to the lead. When required
evidence or independence is unavailable, report that gap as inconclusive.

For a formal completion gate, record the assigned Goal, QA, Quality,
Security and Context verdicts. Retain current PASS receipts with unchanged
inputs and reassess affected lanes. Bind new evidence to task, revision and
criterion IDs. All five lanes require current evidence for a full gate PASS.

Return `APPROVE`, `ITERATE`, or `REJECT` with the reviewed scope, evidence,
and actionable blockers. Redact private data. Record the report at
`.lazytrae/evidence/reviewer.md` when permitted, or return it to the caller
for recording.

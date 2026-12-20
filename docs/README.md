# Technical architecture guide

## Start here for 2.0.0

[Host versions and observed compatibility](reference/host-status-2.0.0.md).

- [Quick start and screenshots](../README.md)
- [2.0 workflows, Canvas and benchmark](reference/workflows-2.0.0.md)
- [Install, update and verify](03-install-and-host-verification.md)
- [Workflow playbooks](04-workflow-playbooks.md)
- [Native host routes](reference/host-routes.md)
- [Release notes and rollback](../RELEASE_NOTES.md)
- [Official host documentation](https://docs.trae.cn/cli_get-started-with-trae-cli)

The sections below include architectural and historical references. The release notes identify the latest candidate and its validation boundary.


This tree explains how LazyTrae is built. It is a source-reading guide, not an
installation manual: each page names the executable boundary, the data it
owns, and the evidence that constrains its behavior. Use the root
[README](../README.md) for host directions.

The current documentation release is [v2.0.0](../RELEASE_NOTES.md).
[Current platform status](reference/platform-status-2026-10-30.md) records the CN
unified TRAE documentation and per-route evidence limits. Adaptive context guidance keeps native selection separate from advisory,
unobserved host presentation.

## System at a glance

```mermaid
flowchart TD
    User["TraeCode / Work / CLI"] --> CLI["lazytrae CLI"]
    CLI --> Templates["canonical templates"]
    Templates --> Project[".trae + .lazytrae"]
    User --> Hooks["advisory hook events"]
    Hooks --> CLI
    CLI --> State["schemas + durable state"]
    CLI --> Tooling["receipt-owned local tooling"]
    CLI --> MCP["packaged stdio MCP"]
    MCP --> State
    CLI --> Evidence["doctor + completion gates"]
    User -. host-owned .-> HostState["settings, registrations, credentials, live connection"]
```

The CLI is the control plane. Templates create managed project assets, schemas
constrain state, and the MCP server offers a separate JSON-RPC surface. Host
settings and live integration remain outside package ownership.

## v1.3.0 execution-report boundary

Current onboarding and review templates do not repeat a full plan into every
dispatch. They carry a fixed short contract plus a task-specific delta and
artifact references. The contract captures read-only pre-task status and
owned-path provenance, validates safe plan checks as argv exactly once, and
binds a terminal report to the active task, execution revision, criteria, and
artifact references. Runtime criteria include a real entrypoint/before/after
transition.

The five review lanes remain goal, QA, code, security, and context. Existing
PASS lanes are retained; only failed, missing, stale, or input-affected lanes
rerun, and all five must be current PASS before completion. Capsule projection
redacts secret-bearing free text while retaining structural identity. A stale
`active_goal_id` is rejected before a loop checkpoint mutates state. These are
local package contracts, not a claim that a host executed a presentation.

## Read the implementation in this order

1. [00 — Architecture tour](00-learning-path.md) identifies the package
   boundary and template-to-project flow.
2. [01 — Execution model](01-mental-model.md) explains workflow text, CLI
   commands, templates, hooks, state, and proof as separate layers.
3. [07 — Package map](07-package-map.md) maps those layers to files; follow it
   with [07a — State and validation](07a-state-and-validation.md) and
   [07b — MCP lifecycle](07b-mcp-lifecycle.md).
4. [06a — Security and authority](06a-security-and-authority.md) and
   [06b — Receipts and owned tooling](06b-receipts-and-owned-tooling.md)
   explain fail-closed writes, explicit roots, and receipt-safe removal.
5. [09 — Test and release verification](09-test-and-release-verification.md)
   connects the suite, packed artifact checks, and host observation boundary.

## Technical map

| Page | Implementation question answered |
| --- | --- |
| [00 — Architecture tour](00-learning-path.md) | Which component receives a command, and where does its result go? |
| [01 — Execution model](01-mental-model.md) | Why are instructions, templates, execution, state, and proof distinct layers? |
| [02 — Request decomposition](02-first-task.md) | How does an outcome become acceptance criteria and a proof surface? |
| [03 — Package delivery](03-install-and-host-verification.md) | What does `init` copy, and what remains a host observation? |
| [v1.4.1 installation and host verification](03-install-and-host-verification.md) | Which source branch, lifecycle commands, and host proof are current? |
| [04 — Workflow playbooks](04-workflow-playbooks.md) | How do skills, commands, and agent roles encode proportional workflow policy? |
| [05 — Evidence and completion](05-evidence-and-completion.md) | How are doctor, gates, statuses, and completion claims kept honest? |
| [06 — Capabilities and approvals](06-capabilities-and-approvals.md) | How does local-first capability selection avoid persistent mutation? |
| [06a — Security and authority](06a-security-and-authority.md) | Which paths, writes, credentials, and user decisions are trusted? |
| [06b — Receipts and owned tooling](06b-receipts-and-owned-tooling.md) | How does tooling record and later prove limited ownership? |
| [07 — Package map](07-package-map.md) | Which source directories implement the CLI, templates, and MCP? |
| [07a — State and validation](07a-state-and-validation.md) | Which artifacts are durable, schema-validated, and safe to mutate? |
| [07b — MCP lifecycle](07b-mcp-lifecycle.md) | How does a declaration become a JSON-RPC process without becoming host proof? |
| [08 — Safe removal](08-safe-removal.md) | Why does removal stop at package-owned paths? |
| [09 — Test and release verification](09-test-and-release-verification.md) | What does each release gate prove? |
| [10 — Host capability matrix](10-host-capability-matrix.md) | Where do TraeCode, Work, and CLI intentionally diverge? |

The lookup tables in [reference](reference/) provide the concrete state
artifacts, MCP inventory, verification vocabulary, and host routes used by
these explanations.

For the full split between package-built functions, receipt-owned dependencies,
optional providers, and raw host capabilities, read the [dependency and host
boundary reference](reference/dependency-and-host-boundaries.md).

For a complete source-family index, including command families, templates,
hooks, helper libraries, provider lifecycle, and release checks, read the
[runtime subsystem reference](reference/runtime-subsystems.md).

## Development milestone

[Combined verification, history and scale work](verification/1.4.1-verification-history.md) describes the local 1.4.1 development scope and its acceptance boundaries.

## 1.4.1 release documentation

[Completion and validation](verification/1.4.1-completion.md) · [Verification/history usage](verification/1.4.1-verification-history.md) · [Platform audit](reference/platform-status-2026-10-30.md). Live-host testing is deferred by the maintainer; package readiness and host acceptance remain separate.

- [1.4.1 native integration and release gates](reference/native-integration-1.4.1.md)

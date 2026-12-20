# Changelog

## [2.0.1] — 2026-12-20

- Recover transaction journals under the associated run lock to prevent concurrent replay failures.
- Detach released locks atomically before removing their contents.
- Publish matching SHA-256 checksums with release archives. See [release details](RELEASE_NOTES.md).

## [2.0.0] — 2026-12-19

- Visual project workspace for engineering, research and operations.
- Adaptive native collaboration with structured, editable visualizations.
- Updated setup, onboarding and release documentation. See [release details](RELEASE_NOTES.md).

## [1.4.2] — Release candidate

- Refined visual Canvas with editable metrics and multi-series trends.
- Adaptive native collaboration and scoped verification; bounded worker observations.
- Local release candidates pending publication.

## [1.4.1] — 2026-11-01

Release date: 2026-11-01. See [release notes](RELEASE_NOTES.md).

Prepare the combined verification/history/scale release, align package/runtime versions, document current native app routes and preserve deferred live acceptance. The current TRAE combines Agent and IDE modes. The IDE project adapter uses .trae assets; legacy work/cli adapter IDs remain compatibility identifiers. Work Skills/manual-MCP and CLI connector descriptions do not establish merged Agent-mode discovery. Hooks remain advisory in this adapter.

### Verification, history and scale

Release **1.4.1** combines the former 1.4.1 and 1.4.2 verification, history and scale scope. Live-host acceptance is **deferred by the maintainer as of 2026-10-30**, and remains pending.

- Retain versioned verification scenarios, compare attempts by their source/criterion/plan subject, and promote an observed failure into an unverified regression scenario.
- Bind rerun review to the exact plan, criterion and captured source. Pending, rejected, stale and used approvals cannot authorize another native attempt; independent verification remains required.
- Inspect checkpoint/decision history through authenticated, paginated reads. Deduplicate identical runtime events with transactional recovery while retaining the original ledger and failed attempts.
- Preserve first-review plan bytes, correct legacy review-state updates, and harden owned-process cleanup against PID reuse and exit races.
- Reduce repeated replay and unnecessary review-source capture in measured local cases. These measurements do not establish whole-task latency, token or cost savings.

TRAE is the merged product with Agent and IDE modes. Legacy ide/work/cli adapter IDs remain for compatibility; the historical Work adapter does not prove merged Agent-mode support. Current TRAE/TRAE CLI banners are recognized without granting readiness.

See the [1.4.1 completion record](docs/verification/1.4.1-completion.md).

All notable public changes to LazyTrae are documented here. Versions follow
[Semantic Versioning](https://semver.org/).

## [1.4.0] - 2026-10-19 — completion pass (isolation, native-state pin, rescan, repin)

Complete the 1.4.0 surfaces on the Trae side: the family-wide per-repo store isolation and foreign-runtime refusal matrix (0b2974c); the native-state runtime pin — foreign-authored native state is refused, a runtime that did not author the state file cannot adopt or rewrite it (8fdd4b6); the reconciled served-project truth — the served dashboard does expose the live git view (`/api/project/git`, 200 behind the session, vendored local collector), correcting the "no git view" wording in the 2026-10-07 entry below (524016f); the conservative Trae rescan adoption of approval/permissions/ACP candidates (d411e4c); and the family repin at source revision `bb696092` — dashboard tree `e55a9c00…`, project tree `16561f3…` — which carries the family's completed project-dashboard UI (dark-first tokens v2, de-tabbed sidebar shell with in-place navigation, six redesigned views, navigation guards, held performance budgets) into this package byte-identically (fd0d407). Host embedding, chat handoff, and wake stay unobserved; host readiness stays pending. See RELEASE_NOTES.md "Completion pass (2026-10-19)".

## [1.4.0] - 2026-10-07 — project platform

Adopt the family's persistent project platform through the Trae-native adapter: the vendored `shared/project/` family re-pins to tree `1feb5646…` (source revision `537f393`; its README no longer links files the family selection excludes and its CLI entry guard resolves symlinked invocation paths instead of silently no-oping), while the Node store at `src/lib/project-state.js` stays Trae's owning adapter (`.lazytrae/state/project.json`, journaled transactions, active-loop identity mapping, neutral `.lazyseries/project.json`). The project-adapter suite gains the no-host-adoption assertion in Trae's own record shape: the host-capability matrix must claim `host-executed`/`host-observed` for no capability without a fresh current-session probe (mutation-proven). The adapter header documents Trae's distinct capability-declaration mapping and the git-observation boundary: the vendored collectors are byte-pinned but wired into no Trae project route (no git view; commit links stay producer-side `source_revision`). Native host embedding, chat handoff, and wake remain unobserved; host readiness stays pending. See RELEASE_NOTES.md.

## [1.4.0] - 2026-10-05

Vendor the family's portable dashboard core byte-identically behind a native Trae adapter, add the authenticated loopback browser UI with queue planning that never starts work, and add the sixteenth core MCP tool `lazytrae.dashboard` (it does not execute tasks). Correct every stale "15 tools" string to 16 across docs, guides, and the managed-entry identity writers. Cover the adapter with CAS/replay, queue-persistence, revision-bound execute/verify, boundary, and lifecycle tests, and prove the standalone MCP package through the documented local `npm pack` tarball route (plain `npm ci` in `packages/mcp` stays blocked until `lazytrae-ai` 1.4.0 is published). Host embedding, chat handoff, and wake remain unobserved; host readiness stays pending. The 1.4.0 project platform stacks on top: the family's persistent project core is vendored into `shared/project/` behind a native opt-in Trae store (`lazytrae project init|read|command`), the core MCP server gains its seventeenth tool `lazytrae.project` (read/command only; never initializes, never schedules), and the project record, dashboard and native loop share one repository identity (`trae:<sha256>`) with plans linking only inspected native runs. See RELEASE_NOTES.md for the full 1.4.0 scope and residual limits.

## [1.3.5] - 2026-10-02

Run real runtime-floor exercises, bound hook input while preserving refusal contracts, and distinguish current native platform routes. Keep CLI Node 18 separate from optional LSP Node 20. Exclude generated optional-provider dependencies from packed releases; update dependency regressions. See RELEASE_NOTES.md for verification scope and pending native host acceptance.

## [1.3.4] - 2026-09-30

Repair installed hook dependencies, stale loop writers, iteration accounting and terminal outcomes. See RELEASE_NOTES.md for package verification scope and pending native host acceptance.

## [1.3.3] - 2026-09-28

This local candidate repairs SessionStart state parsing and aligns runtime and package metadata. See RELEASE_NOTES.md for verification scope and pending host acceptance.

## [1.3.2] - 2026-09-27

The current runtime recommends Node.js LTS 24 and supports Node.js 22.
See RELEASE_NOTES.md for the release scope and remaining host limits.

### Fixed

- Verification reports are written incrementally and bound to task identity and revision before a completion verdict is accepted.
- Stage checks stay focused, final verification runs once, and run digests replace repeated full-context reads and active polling.
- Local-first onboarding and package/runtime version identities advance together; host readiness remains pending until current observation.

## [1.3.1] - 2026-09-23

- Follow-up fixes bind evaluation snapshots to bytes, report honest integrity and measurement scope, and close confirmed routing, isolation, and context-tool gaps; see RELEASE_NOTES.md for product-specific scope.
- Removed obsolete agent-session attribution and port setup notes; NOTICE and LICENSE retain project credits.
- New installations recommend Node.js LTS 24, with Node.js LTS 22 as the supported alternative. Node 18/20 checks cover legacy compatibility only.

## [1.3.0] - 2026-09-16

### Added

- Dual activation: explicit start-work and natural-language implementation
  requests converge on the same execution authority and gates;
  `execution_intent` (plan_only|execute) is persisted separately and defaults
  to plan_only. Explanation, quoted-command, and plan-only requests never
  mutate product files.
- Progressive milestones with scoped decision gates: provisional milestones
  never dispatch; cycles, missing IDs, and dangling links are rejected;
  recommendations never auto-approve and only transitive dependents block.
- Human plan-edit reconciliation at execution boundaries: cosmetic edits
  preserve evidence, semantic edits invalidate only affected tasks and their
  transitive dependents, and stale results cannot update newer plan state.
- Cross-plan decision ledger (`decisions/ledger.jsonl`): immutable events,
  replay-derived active view, scoped corrections, visible malformed-record
  failure.
- Verification tiers V0-V3 with receipt reuse: lowest sufficient tier selected
  from changed boundary and risk; green receipts reused while inputs and
  covered behavior are unchanged.

- Local-first onboarding and honest host readiness: package checks validate
  local files only and every host stays pending until observed in a fresh
  session; no tag, release, or installation is published from this change.

## [1.2.3] - 2026-09-14

### Changed

- MCP declarations are validated before use. Every declared server must use a
  space-free `command`; a violation reports a typed error naming the server and
  the remediation. Only `${workspaceFolder}` is expanded, and an unsupported
  variable is reported instead of passed through.
- `init` presents the project-level MCP opt-in as a host setting and states that
  enabling the toggle is not an observation that a server is running.
- `status` prints the remaining step per host and names the failing component,
  keeping package readiness and host readiness separate.
- Plan parsing accepts `## TODOs` and the legacy `## Todos` heading. A non-empty
  plan that parses zero tasks fails with an actionable error, and missing or
  duplicate task identifiers are reported rather than guessed.
- Shipped hook patterns use POSIX character classes instead of `\s`, so a host
  command shim without extended-class support cannot silently disable the
  destructive-command guard.
- Local-first onboarding is unchanged: the durable lifecycle launcher remains the
  only supported promotion path, and generated candidates stay inert until a
  selected build is observed.
- Host readiness reporting is unchanged: package checks, generated files, and a
  probe remain package evidence only, and no host is claimed ready without
  current-session observation.

### Notes

- Workflow and decision-memory features are deferred to v1.3.0 and are not part
  of this patch.

## [1.2.2] - 2026-09-05

### Changed

- Automatic selection now uses bounded native current task/loop/session context
  only when its complete identity matches; incomplete or mismatched context is
  not reused.
- Handoff and hook presentation retain advisory host semantics
  (`presented-to-host` / `not-observed`) rather than claiming proprietary Trae
  execution.
- Init and sync preflight managed MCP/config conflicts, use transactional
  receipt-owned promotion, and preserve caller state, evidence, modified,
  unknown, and linked paths across success and interruption.
- Added compact execution/report templates: read-only status and owned-path
  provenance, once-validated safe argv checks, task-delta/artifact references,
  identity-bound terminal results, and runtime before/after transitions.
- Retained all five completion lanes while rerunning only failed, missing,
  stale, or input-affected lanes; stale active-goal checkpoints now reject
  before state mutation.
- Redacted secret-bearing free text from projected context capsules without
  altering their structural identity.
- Retained local-first onboarding and the boundary between package readiness
  and observed host readiness.
- Updated current package, runtime, generated templates, documentation, and
  release guidance to v1.2.2. Historical release detail remains in this
  changelog and Git history; the root `RELEASE_NOTES.md` is the single current
  release note.

### Verification

- The explicit native context packet reduced from 7,227 to 1,076 bytes
  (85.11%). This is packet-only evidence, not a token, worker, host-speed, or
  proprietary-host execution claim.
- Release validation covers version/template parity, documentation checks,
  deterministic packed artifacts, installed CLI lifecycle/adaptive smoke paths,
  caller-file preservation, compact execution contracts, stale-goal rejection,
  and context redaction.

## [1.2.1] - 2026-08-30

### Fixed

- Forwarded SIGINT during optional-provider startup and waited for the child
  process to exit, preventing an interrupted startup from lingering until its
  timeout.

### Changed

- Summarized measured v1.2.0 efficiency evidence in the README.
- Expanded pull-request release safety checks and added weekly supported-Node
  compatibility and dependency-freshness coverage.
- Updated current package, runtime, template, and documentation authorities to
  v1.2.1 while retaining v1.2.0 release history and migration evidence.
- Preserved local-first onboarding and the boundary between package readiness
  and observed host readiness.

### Verification

- Release classification pins the historical v1.2.0 release-note digest and
  verifies current package, publication, standalone MCP, and full-suite gates.

## [1.2.0] - 2026-08-28

### Changed

- Required fresh revision-bound completion evidence, atomic recoverable state,
  task-owned execution leases, bounded cost telemetry, and deterministic
  risk-scaled verification.
- Preserved local-first onboarding and the separation between package
  readiness and observed host readiness.
- Bound TraeCode host adapters and status to current capability fingerprints;
  adopted current TraeCode and TraeCode CLI product names.
- Hardened network, MCP, filesystem, dirty-tree, and lifecycle ownership
  boundaries while preserving user-modified and unrelated state.
- Updated current package, tooling, MCP, lifecycle, candidate, template, and
  documentation release authorities to v1.2.0; historical artifacts and
  independent contract versions remain unchanged.

### Verification

- Added release-version classification, immutable-history checks, offline
  package installation, and synchronized paired-product parity gates.

## [1.1.0] - 2026-08-19

### Changed

- Published v1.1 native-host documentation boundaries for three independent
  surfaces: Trae IDE, Trae Work, and Trae CLI.
- Kept local-first onboarding on the release-owned launcher while preserving
  the boundary between package evidence and host-owned execution.
- Defined distinct generator, profile, probe, package-readiness, and
  host-readiness evidence modes. Current writers are v2; v1 receipts remain
  immutable, read-only compatibility inputs.
- Documented Work's explicit `--client`/`--execution` matrix and its
  desktop/local-only local-worktree, executable, skills-path, and bundle
  boundary.
- Documented `.traecli/` candidates as receipt-owned inert configuration that
  needs an exact fingerprinted probe before any structured-runner invocation.

### Security and removal boundaries

- No universal host CLI, marketplace publish/install, cloud upload, or native
  capability is claimed. Host discovery, registration, credentials, sessions,
  connector launch, and execution stay host-owned.
- Offboard and removal preserve host registrations and caller-modified
  candidates; package evidence cannot grant host-removal authority.

### Verification

- Current documentation separates package readiness from host readiness and
  retains `pending` until current fingerprint-bound probe, registration,
  session, MCP, and observation evidence agree.

## [1.0.3] - 2026-07-20

The durable route requires **Node.js LTS 20 or newer** and **Git**. It accepts
only `https://github.com/elvinzhao10/LazyTrae.git`; `lifecycle onboard`,
`lifecycle update`, `lifecycle status`, and plan-first `lifecycle offboard`
manage
`LazyTrae/{active.json,launcher.js,releases/,receipts/,rollback/,staging/,locks/}`.
`node "<install-root>/LazyTrae/launcher.js"` remains stable after source
deletion. Same-version ref movement requires `--confirm-revision <full-sha>`;
runtime replacement uses scoped offboard/re-onboard. Package success leaves
**HOST READINESS: PENDING** until current observation.

### Added

- Adaptive harness contract (`adaptive-harness-contract.v1.json`) shared
  byte-identical across LazyTrae and LazyBuddy, with paired sha256 digest
  parity and no runtime coupling between repositories.
- Ten behavioral fixtures under `contracts/fixtures/v103/` covering direct,
  assisted, planned, orchestrated, long-horizon, provider-fallback,
  explicit-override, escalation-bound, and responsibility-ownership
  scenarios.
- Thin adaptive adapter for LazyTrae (`adaptive-decision.js`,
  `adaptive-mapping.js`, `adaptive-snapshot.js`, `adaptive-explanation.js`)
  that extends the existing detector, broker, loop state, and completion-gate
  seams without duplicating execution logic.
- Optional additive `adaptive` snapshot block in loop/run state
  (single-writer, backward-compatible); existing v1.0.2 state without the
  block continues to load.
- Deterministic seven-step decision policy: explicit override then compatible
  continuation then long-horizon then orchestrated then planned then
  assisted then direct, selecting the lowest sufficient mode.
- Bounded escalation: at most two automatic depth escalations per decision,
  after which a blocked-state record is produced.
- Authority-safe capability fallback with substitution reporting through
  existing status surfaces.
- Adaptive explanation through the existing `completion-status` command
  output (mode, selected stages, responsibilities, capabilities,
  not-selected, approval required).
- Capability-qualified Trae IDE, Trae Work, and Trae CLI mappings.

### Changed

- `formatAdaptiveExplanation` now surfaces `Reasons:` and `Substituted:`
  sections when fallback occurs.
- `completion-status` command output extended with the adaptive explanation
  when an `adaptive` block is present in state.
- Updated package, runtime, template, and onboarding identities to v1.0.3.
  Local-first onboarding remains the primary route.

### Continuation and Evidence Freshness (W4.5 + W4.6)

- Compatible continuation resume: when a Section 11 snapshot is supplied via
  `context.snapshot` and both `requestDigest` and `revisionMarker` match the
  fresh values, the classifier resumes the saved `currentStage`, preserves
  the snapshot's `mode`, and carries over `escalationCount` per plan Section
  6 step 2. Incompatible revision markers or request digests force a fresh
  decision; the original snapshot is preserved in-place for diagnosis.
- Evidence freshness: when `context.prior_snapshot.revisionMarker` differs
  from `context.current_revision_marker`, the classifier restarts from the
  `understand` stage in assisted mode and emits stale / re-verification
  reasons (plan Section 18). No new lineage database is introduced; the
  existing `completion-gates.js` verifier surface is reused.
- `revisionMarker` is now accepted via `composeDecision`/`buildSnapshot`
  options so the orchestrator can supply a content-derived marker; the
  default remains `git:HEAD` for backward compatibility.

### Known v1.0.3 gaps

- Live-host QA: Trae IDE, Trae Work, and Trae CLI live-host verification
  PENDING (no live host available in the release session). Package evidence
  and fixture-based parity verified; live-host evidence not captured.

### Unchanged

- Authority boundaries: read-only and package-owned capabilities activate
  automatically; installations, persistence, host settings, credentials, and
  remote access require approval.
- Host readiness boundaries: package evidence is not live-host evidence.
- No new MCP servers, remote providers, host settings, or production
  dependencies.
- No cross-repository runtime dependencies.
- No state-store replacement or memory migration.
- No dynamic command or hook registration.
- Explicit named workflows (`lazy-ulw-plan`, `lazy-start-work`,
  `lazy-review-work`, `lazy-ulw-loop`) remain authoritative.

### Verification

- Package checks validate local files and declarations only; host discovery
  and MCP connection remain pending until a fresh Trae session is observed.


## [1.0.2] - 2026-07-18

### Changed

- Shipped the local-first onboarding hotfix: a v1.0.2 release can be run from
  its permanent folder while package readiness stays separate from observed
  Trae host readiness.
- Updated current package, runtime, template, and onboarding documentation
  identities for the v1.0.2 release.
- Prepared all six package and lockfile pairs for reproducible publication.
- Made the permanent release launcher the primary route, including paths with
  spaces, with no dependency on a global `lazytrae` PATH entry.
- Qualified IDE/Work behavior as prerelease observation and kept every current
  host result pending until Computer Use or user-supplied evidence verifies a
  real Skill/command and the core MCP connection.
- Standardized Work and CLI on paste-ready MCP JSON; no undocumented universal
  Trae CLI registration command is prescribed.

### Fixed

- Refused initialization without an ancestor Git project before any mutation,
  preventing accidental wrong-parent changes.
- Delayed the terminal `Done.` message until Work installation and load-check
  both succeed.
- Made Work skill installation rollback transaction-owned writes while
  preserving concurrent or replaced caller content and allowing clean retry.

### Verification

- Package checks validate local files and declarations only; host discovery and
  MCP connection remain pending until a fresh Trae session is observed.

## [1.0.1] - 2026-07-17

### Fixed

- Prevented Node's test discovery from recursively treating the fixture runner
  itself as another test process.
- Isolated temporary npm cache and log state so test results do not depend on a
  contributor's global npm cache ownership or contents.

### Changed

- Updated GitHub Actions to current SHA-pinned artifact and checkout releases.
- Clarified source installation, project initialization, the Trae `onboard`
  prompt, release downloads, and the contribution workflow.

### Verification

- The complete package suite, publication checks, package dry run, YAML workflow
  parsing, and an installed CLI/MCP smoke path are release gates.

## [1.0.0] - 2026-07-16

- First stable public release of the self-contained LazyTrae CLI, project
  templates, local MCP server, completion gates, and explicit optional-tooling
  lifecycle.

[1.0.3]: https://github.com/elvinzhao10/LazyTrae/compare/v1.0.2...v1.0.3
[1.3.0]: https://github.com/elvinzhao10/LazyTrae/compare/v1.2.3...v1.3.0
[1.2.3]: https://github.com/elvinzhao10/LazyTrae/compare/v1.2.2...v1.2.3
[1.2.2]: https://github.com/elvinzhao10/LazyTrae/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/elvinzhao10/LazyTrae/compare/v1.2.0...v1.2.1
[1.1.0]: https://github.com/elvinzhao10/LazyTrae/compare/v1.0.3...v1.1.0
[1.0.2]: https://github.com/elvinzhao10/LazyTrae/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/elvinzhao10/LazyTrae/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/elvinzhao10/LazyTrae/releases/tag/v1.0.0

[1.3.4]: https://github.com/elvinzhao10/LazyTrae/compare/v1.3.3...v1.3.4
[1.3.5]: https://github.com/elvinzhao10/LazyTrae/compare/v1.3.4...v1.3.5
[1.4.0]: RELEASE_NOTES.md

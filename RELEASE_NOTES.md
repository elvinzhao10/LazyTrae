# LazyTrae v2.0.1

This maintenance release corrects a concurrent transaction recovery race found in the main-branch CLI suite and retains the 2.0 workflow and contracts.

## Eval-driven fixes

- Acquire the run lock before inspecting or recovering journals. Concurrent identical event replay remains idempotent and conflicting events are rejected.
- Detach released locks atomically before removing their contents.
- Generate and publish a matching SHA-256 checksum for the release archive.

## Measured efficiency

No new speed claim is made for this patch. Earlier matched results are in the [2.0 professional-work evaluation](docs/reference/evaluation-2.0.0.md).

## Host capability matrix

The [2.0 compatibility guide](docs/reference/host-status-2.0.0.md) records earlier host observations. TRAE hosted authorization remains separate from package verification.

## Migration and upgrade

Use the verified v2.0.1 release archive or pinned source tag, preserving the previous package and receipts. See the [installation guide](docs/03-install-and-host-verification.md).

## Known risks

Current host activation still depends on the selected native client and authorized account.

## Rollback

Use the receipt-aware lifecycle rollback route. Retain project state and user settings.

## Prior release notes

# LazyTrae v2.0.0

[2.0 professional-work evaluation](docs/reference/evaluation-2.0.0.md) covers the post-release matched hosted benchmark and iterative delivery results.

LazySeries 2.0.0 unifies the family around native agent workflows and an interactive project workspace. The installation guide describes both the versioned release and checksummed local archive routes.

## Why this major release

The first generation established persistent plans and verification for coding. The 2.0 design extends that foundation to research, analysis, operations and technical delivery with a shared visual project model. It reduces the amount of explicit orchestration a model must handle: an agent can focus on the task, choose native collaboration when it pays off, and commit a titled visual result using a compact intent-level command. Human readers can inspect decisions, evidence and worker activity directly.

The native host controls model choice, scheduling, permissions, peer communication and sessions. LazySeries supplies the project record, bounded visualization formats, routing guidance and evidence semantics across the six integrations.

## Eval-driven fixes

- Focused Canvas with responsive widget groups, category filtering, interactive chart periods, sortable comparisons and source-backed decisions.
- Native visualization tool publishes one titled widget through the shared revision-checked project command, with automatic source binding checks and compact save receipts. Host-specific scheduling and handoffs share one coordination guide.
- Lean verification that matches the task, including bounded worker telemetry and application-specific evidence.
- Cohesive family documentation, native installation instructions, new example screenshots and recovery paths.

## Measured efficiency

In the matched synthetic research-to-build trial, GPT-5.4 through Magpie completed the guided Kimi session in 73.10 seconds (7/7 common checks plus native publication) versus 84.84 seconds (5/7 common checks) in the general session. The guided path used 18.1% fewer total input tokens including cache and 61.2% more uncached input. See the [workflow and benchmark guide](docs/reference/workflows-2.0.0.md) for the task, quality and cost tradeoffs.

## Host capability matrix

TRAE CN is compatibility-only. The unified desktop and current 0.225.0 CLI are the active targets. The local 2.0 CLI package installed, registered and removed its native dashboard connector; its Canvas and Agents views passed the extracted-package browser capture. Signed-in desktop and hosted agents remain unavailable. [Installation and host verification](docs/03-install-and-host-verification.md) · [Native routes](docs/reference/host-routes.md).

## Migration and upgrade

Keep the preceding release and its receipt. Verify the downloaded archive's SHA-256, select the native host route in the [installation guide](docs/03-install-and-host-verification.md), update through the supported durable lifecycle and reload the selected host. Use a disposable project to confirm discovery and browser access before upgrading active work. Project records and user settings are separate from the package.

## Known risks

Host readiness remains specific to the installed build, account access, native hooks and worker identity delivery. Package readiness cannot establish native activation and a successful model turn cannot establish all integration capabilities. Current Mainland host channels are the primary targets where editions differ. Retired editions are outside active 2.0 support.

## Rollback

Retain the previous immutable package and host installation receipt. Follow the existing lifecycle recovery route, then reopen the host session and verify the restored package. If a project has been edited during the trial, retain its source history and state; rollback of the package does not imply rollback of project content.

## Prior release notes

# LazyTrae v1.4.2

Local release candidates with edited Canvas widgets, adaptive native collaboration, bounded worker telemetry and title-based structured source updates. The five working native browser routes passed open and reload; TRAE remained compatibility-only. Hosted tests and package acceptance had independent evidence.

## Earlier release notes

# LazyTrae v1.4.1

Released **2026-11-01**. Better verification history, resumable work, and app-specific integration.

## Eval-driven fixes

- Save verification scenarios and compare attempts against the matching task, plan, and source revisions.
- Turn an observed failure into a regression scenario without losing the original evidence.
- Keep rerun approvals tied to the work reviewed; stale or consumed approvals cannot authorize another attempt.
- Inspect checkpoint and decision history while keeping failed attempts visible.

## Measured efficiency

Reuse matching evidence and avoid repeating unchanged source capture. Simple tasks keep a direct path; local measurements do not establish universal speed, token, or cost savings.

## Host capability matrix

TRAE IDE and CLI use distinct adapters. Follow the current-client guide for Agent mode and legacy Work assets. [Compatibility and setup](docs/reference/native-integration-1.4.1.md).

## Migration and upgrade

Follow the [installation and update guide](docs/03-install-and-host-verification.md) for your app. Keep project history and local settings, then reload or restart the selected client and verify the integration.

## Known risks

Host readiness depends on your app, build, and permissions. Package checks and native loading do not establish model-driven acceptance. See the [host guide](docs/reference/native-integration-1.4.1.md) for the supported route and verification requirements.

## Rollback

Use the receipt-aware removal or rollback flow in the [host guide](docs/reference/host-routes.md); preserve modified files and project evidence.

[Previous releases](https://github.com/elvinzhao10/LazyTrae/releases) · [Changelog](CHANGELOG.md)

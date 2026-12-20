# Package delivery

## 2.0.0 installation and upgrade checklist

[Host versions and observed compatibility](reference/host-status-2.0.0.md).

1. Select the supported route for your installed TRAE client. Use official host documentation for account configuration.
2. Select the checksummed versioned archive or immutable published source revision. Keep the previous package and its receipt for recovery.
3. Follow the durable lifecycle and native plugin or connector instructions below for the selected host. Keep existing user configuration and project records.
4. Start a fresh native session. Confirm the expected plugin or MCP connector is available. Open a disposable plan in the host browser using the returned local dashboard URL and access key.
5. Confirm project identity and one real workflow. Package readiness, live connector discovery, hosted execution and native browser rendering are separate observations.

### Install the versioned archive

The [v2.0.0 release page](https://github.com/elvinzhao10/LazyTrae/releases/tag/v2.0.0) provides immutable assets once published. Download `lazytrae-ai-v2.0.0.tgz` and `SHA256SUMS` from that release. Verify the archive entry in `SHA256SUMS` before extracting or installing. The commands below use the local host installation path; keep the extracted directory or package prefix while referenced. Use a disposable workspace/profile for initial acceptance. The durable GitHub-pinned lifecycle is described separately below.

Install the verified local npm archive into a disposable prefix. Use the executable under that prefix, not a globally installed earlier version:

```sh
npm install --prefix "/absolute/path/to/local-prefix" "/absolute/path/to/lazytrae-ai-v2.0.0.tgz"
"/absolute/path/to/local-prefix/node_modules/.bin/lazytrae" --help
"/absolute/path/to/local-prefix/node_modules/.bin/lazytrae" --root "/absolute/path/to/project" project init --actor local:owner
"/absolute/path/to/local-prefix/node_modules/.bin/lazytrae" --root "/absolute/path/to/project" mcp --dashboard-only --print-config
```

Cold offline installation of the GitHub-format local npm archive and project initialization passed. Registry publication is independent of the GitHub release; use the downloaded archive unless the requested exact version is available in your npm registry. The native CLI 0.225.0 accepted `mcp add-json NAME JSON`, listed the resulting entry and removed it on request in an isolated profile. Use the native IDE/Agent MCP registration directions below. Hosted TRAE remains compatibility-only.

After installation, inspect the exact plugin or connector in the selected host, open a local dashboard on a sample workspace, and reload it. Use the corresponding host uninstall/remove operation to leave the disposable profile clean, and retain the previous archive for rollback.


TRAE is compatibility-only while hosted account authorization is unavailable. Local CLI installation and MCP initialization remain supported checks.



**Current documentation release: v2.0.0.** The package can create evidence;
only the selected host can supply discovery and live-session evidence.

This page explains the deployment boundary in code terms. The CLI contains canonical templates and a local MCP runtime; it does not contain Trae's settings database, session state, or live connector process table.

## Durable lifecycle

After the official tag is published, select `https://github.com/elvinzhao10/LazyTrae/tree/v2.0.0` as the verified source revision for onboarding or update. Preserve the previous version and its receipts. Use the matching native host route. The local archive procedure above does not create a durable source lifecycle receipt.

Prerequisites are **Node.js LTS 24 (recommended) or 22 (supported alternative)** and **Git**. The lifecycle also accepts Node.js LTS 20 for compatibility. Bootstrap with
`lifecycle onboard` only from the verified official GitHub origin
`https://github.com/elvinzhao10/LazyTrae.git` (optionally without `.git`, or
with `/tree/<ref>`). The bootstrap checkout is transport only.

After promotion use `node "<install-root>/LazyTrae/launcher.js"`.
`lifecycle status`, `lifecycle update`, and plan-first `lifecycle offboard`
operate on the exact durable tree
`LazyTrae/{active.json,launcher.js,releases/,receipts/,rollback/,staging/,locks/}`.
The original checkout may be deleted.

The default install root is `~/Library/Application Support/LazySeries` on
macOS, `${XDG_DATA_HOME:-~/.local/share}/lazyseries` on Linux, and
`%LOCALAPPDATA%\LazySeries` on Windows. A moved same-version tag requires
`--confirm-revision <full-sha>`; a tag name is not immutable identity. If Node
moves and status reports `STALE_RUNTIME`, use a fresh verified checkout for
scoped offboard and re-onboard; do not rewrite `active.json` or receipts.
Platform defaults are package behavior, not host-support evidence:
**HOST READINESS: PENDING** until current observation.

## Host onboarding

Open or link the durable release selected by `lifecycle status` in the selected Trae host. Give the agent
`https://github.com/elvinzhao10/LazyTrae`, and type `onboard`. The agent detects
or asks whether you use TRAE Desktop (Agent or IDE window) or TRAE CLI. It runs safe package checks and
reports package readiness separately from host readiness. Before copying Work
Skills, adding a Settings → MCP connector, or registering TRAE CLI it asks for
approval, gives one exact host action, and waits. After the response it
inspects the app with Computer Use; reload/new-session is a separate action.
If Computer Use is unavailable, a user-pasted verbatim status or screenshot is
observed evidence; without either, **HOST READINESS: PENDING**.
Verify one real Skill/command and the expected `lazytrae` core MCP connection;
local checks alone leave host readiness pending.

The installed onboarding guidance keeps its execution handoff compact: it
records only read-only pre-task provenance, validated safe argv checks, the
task-specific delta, and evidence references. It does not paste a full plan or
role description into every dispatch, and it does not convert package records
into host-execution evidence.

The release launcher and generated configuration are the **documented package
route**. The supplied macOS IDE/Work results are an **observed prerelease
route**. In a trusted workspace, TRAE CLI 0.221.0 reads the generated
project connector. Use the native MCP settings for CLI builds with different behavior.

For a legacy TraeWork app, run the absolute local launcher with `load-check --host legacy-work`; for
CLI, use `load-check --host cli`. Copy only the JSON between
`LAZYTRAE_MCP_JSON_BEGIN` and `LAZYTRAE_MCP_JSON_END`. After approval, paste it
into Work's **Settings → MCP**. For CLI 2.0 manual setup, pass one server
object to `traecli mcp add-json NAME JSON`. Registration and tool discovery
passed in an isolated 0.221.0 profile. Model-backed operation remains pending. No public universal MCP registration
command is assumed.

## v1.1 independent native-host evidence

IDE project assets, Work profiles, and CLI candidates are separate package
outputs. Work requires both `--client desktop|web|mobile` and
`--execution local|cloud`; only desktop/local permits a local worktree,
executable, skills path, or bounded probe. Web/mobile/cloud descriptions do
not upload data or invoke a cloud account.

`traecli-candidate generate` writes receipt-owned `.traecli/` files. They are
inert configuration, not host discovery, MCP registration, execution, package
installation, or marketplace publication. `host-probe` performs only bounded,
credential-free host introspection. Current v2 writers keep host readiness
pending until fingerprint-bound probe, registration, session, MCP, and live
observation evidence agree; historical v1 receipts are read-only inputs.

## Template installation pipeline

`packages/cli/src/commands/init.js` is the installer. It resolves the target project, copies or merges files from `packages/cli/templates/`, and then runs the selected host's load check. `sync.js` follows the same managed-content rules for later updates. The safe-write and managed-block helpers prevent an update from silently overwriting protected destinations.

In v1.3.0, init and sync preflight managed MCP/config conflicts and use the
receipt-owned transactional promotion path. Caller state, evidence, modified,
unknown, and linked paths remain preserved; an interrupted promotion publishes
no partial receipt and can be retried cleanly.

The templates produce `.trae/` workflow assets and `.lazytrae/` schemas/state
defaults. The executable companion and packaged MCP server are separate
installed artifacts. Project declarations use the stable durable launcher, so
the self-contained bundle does not need the source checkout after installation.

## Two evidence channels

```mermaid
flowchart LR
    Templates["canonical templates"] --> Init["init / sync"] --> Ready["load-check + doctor"]
    Host["selected Trae surface"] --> Session["reopen/reload/new session"] --> Live["observed integration"]
    Ready -. does not imply .-> Live
```

The first channel supports claims about project assets and local contracts. The second supports claims about Trae discovery, hook execution, and MCP connection. Keeping them separate is what lets uninstall be safe: package removal cannot guess where a host stored registrations or settings.

## Delivery surfaces

Use `--host desktop` for the unified TRAE application. The IDE window uses
project-level MCP. For the Agent window, register the project-bound
dashboard connector in Local MCP settings for a local task. Use `--host cli`
for the separate TRAE CLI, or `--host legacy-work` for an existing TraeWork
installation. Discovery and connection still require observation in the
selected host. [TRAE MCP setup](https://docs.trae.cn/ide_add-mcp-servers) The detailed host adapters are in [Host capability matrix](10-host-capability-matrix.md) and [Host routes](reference/host-routes.md).

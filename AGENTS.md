<!-- lazytrae:managed:start:onboarding -->

## Current TRAE product and adapter names — checked 2026-10-30

[Official TRAE documentation](https://docs.trae.cn/enterprise_traecode-and-traework-merged-as-all-new-trae) describes the merged TRAE application with **Agent mode** and **IDE mode**, plus desktop, web and mobile clients. TraeCode and TraeWork are legacy product names. Select the actual mode, region and build before using a package route.

`--host desktop` prepares the unified app’s local project assets. Use the IDE window for project-level MCP and the Agent window’s Local MCP settings for a local task. `ide` remains a desktop alias. `legacy-work` (alias `work`) is for the old TraeWork installation. `cli` selects the separate TRAE CLI. A version/help probe recognizes current TRAE/TRAE CLI banners but never proves a mode, plugin discovery or readiness. No migration, uninstall, host-setting edit or credential action is performed by this guide.

# AGENTS.md — LazyTrae setup guide

> **Agent:** use this guide to install, verify, and safely remove LazyTrae.
> For everyday workflow use, see the [LazyTrae README](https://github.com/elvinzhao10/LazyTrae#readme).

LazyTrae prepares local projects for **TRAE Desktop** and **TRAE CLI**, with a recovery route for legacy TraeWork. The release-owned local launcher supplies the portable installer,
verification gate, and local MCP server. Automated package checks run on
Ubuntu and macOS in the repository workflows; host behavior keeps the evidence labels below. The current
documentation release is `2.0.1`.

The source repository audit at `docs/reference/platform-status-2026-10-30.md`
records version-specific native features and legacy route limits.

## Durable onboarding (start here)

For new installations, use **Node.js LTS 24 (recommended)** or **Node.js LTS 22 (supported alternative)**, plus **Git**. Node.js LTS 20 is also accepted by the lifecycle for compatibility; Node 18 jobs are legacy CI checks only. Bootstrap only from the
verified official origin `https://github.com/elvinzhao10/LazyTrae.git` (or the
same URL without `.git`). The first checkout is transport only; it is not the
installed runtime and may be deleted after successful promotion.

```text
node "<verified-source-root>/lazytrae-plugin/packages/cli/bin/lazytrae.js" lifecycle onboard --source https://github.com/elvinzhao10/LazyTrae --install-root "<absolute-install-root>" --project "<absolute-project-root>" --json
node "<install-root>/LazyTrae/launcher.js" lifecycle status --install-root "<install-root>" --project "<project-root>" --json
node "<install-root>/LazyTrae/launcher.js" --root "<project-root>" <command>
```

The default install root is `~/Library/Application Support/LazySeries` on
macOS, `${XDG_DATA_HOME:-~/.local/share}/lazyseries` on Linux, and
`%LOCALAPPDATA%\LazySeries` on Windows. The exact product tree is
`LazyTrae/{active.json,launcher.js,releases/,receipts/,rollback/,staging/,locks/}`.
Never install into a temporary or cache directory and never fall back to
`PATH`, `npx`, or a global `lazytrae`.

If lifecycle state collides with an existing path, preserve the caller
workspace. Only an explicitly verified lifecycle-owned sibling bootstrap lock
or product `staging/`/`locks/` artifact is recoverable; never remove or replace
caller workspace files.

## `onboard` protocol

When the user types `onboard`:

1. Scan the complete current message and detect the host from the open app. If
   it is not unambiguous, ask whether the user is using **TRAE Desktop** (Agent or IDE window)
   or **TRAE CLI**. Offer legacy TraeWork only for an older installation. Do not run setup while the host is ambiguous.
2. Run `lifecycle status` through the durable `launcher.js`. If absent, use the
   verified source entrypoint to run `lifecycle onboard`; if blocked, stop and
   report the exact issue without editing lifecycle state.
3. When upgrading from an earlier release, inventory managed versus modified/unknown
   assets first. Replace only managed assets, preserve user changes, and
   record any conflict.
4. Run only safe package checks and project-local setup through the local
   command: `init --host desktop|cli`, `sync`, `load-check --host <host>`, and
   `doctor`. These inspect or write the selected project only. Do not enable
   optional providers or change credentials, dependencies, lockfiles, or host
   settings.
5. For TraeWork, copying Skills to the host directory is a host-managed
   mutation. Run `node "<install-root>/LazyTrae/launcher.js" --root "<project-root>" init --host legacy-work` only after the
   approval gate below; the package check before approval must remain read-only.
6. Report **package readiness** separately. It covers local files, the
   generated declaration, and local contracts; it never proves host discovery,
   hook execution, a running session, or an MCP connection.
7. Before any host-managed mutation (Work Skills copy, a Settings → MCP entry,
   or TRAE CLI registration), ask for explicit approval naming the exact host
   action. Never automate marketplace, account, model, credential, or app
   setting changes.
8. After approval, give exactly **one** concrete GUI/host action and then wait.
   Do not bundle reload, connector setup, and a test into one handoff.
9. After the user responds, inspect the corresponding app with Computer Use.
   If Computer Use is unavailable, accept a user-pasted verbatim status or
   screenshot as observed evidence. Otherwise keep host readiness **PENDING**.
   If the host needs a reload or new session, give that as the next single
   action, wait again, and inspect again.
10. In the observed session, verify one real LazyTrae Skill or command and every
   expected MCP connection for the selected route. The base package expects one
   `lazytrae` core MCP connection (18 tools after connection, including the
   strictly opt-in `lazytrae.project` record tool); seven optional
   placeholders remain disabled unless separately selected.
11. Report `package readiness` and `host readiness` as separate fields. Without
    a current Computer Use or user-supplied observation, **HOST READINESS:
    PENDING** even when every local check passes.

Availability labels are evidence boundaries: the release-owned launcher and
generated configuration are the **documented package route**; IDE/Work behavior
seen in the supplied macOS reports is an **observed prerelease route**; and a
current host stays **HOST READINESS: PENDING** until it is actually observed.
The supplied QA could not access TRAE CLI, so its live-host route is explicitly
unverified even though the package can generate its local configuration.

## v1.1 native-host boundary

The unified TRAE app has Agent and IDE windows. Select the current window and build before verifying native discovery. A generated
file, a successful package check, or an accepted profile never promotes
**package readiness** to **host readiness**. The host owns discovery,
registration, session lifetime, connector launch, and credentials; LazyTrae
owns only the described local generator, profile, probe, and evidence records.

- **IDE:** generated `.trae/` project assets are package evidence. A bounded
  IDE probe may inspect declared capabilities without claiming that the host
  loaded hooks, skills, or MCP.
- **Work:** choose both `--client desktop|web|mobile` and
  `--execution local|cloud`. Only the explicit `desktop`/`local` profile may
  use a local skills path, local worktree, and fingerprinted bounded probe.
  Profiles for web, mobile, or cloud are descriptors only: there is no upload,
  login, account, credential, or cloud action.
- **CLI:** `traecli-candidate generate` writes receipt-owned `.traecli/`
  candidate files. They are inert, configuration-only artifacts; they are not
  a discovery mechanism, registration, or native execution claim. A candidate
  runner can be invoked only after an exact fingerprinted host probe proves the
  selected structured runner for the selected session and worktree.

Current readiness writers emit v2 records and preserve `host_readiness:
pending` until fingerprint-bound probe, registration, session, MCP, and live
observation evidence are all current. Historical v1 receipts are read-only
compatibility inputs, never active writers. Never publish to or install from a
marketplace, upload project data to a cloud service, or invent a native command
for any host.

## Select the host route

| Host | Skills and project assets | MCP step and expected observation |
| --- | --- | --- |
| **TRAE Desktop, IDE window** | Documented package route: project `.trae/` skills, commands, rules, agents, hooks, and `.lazytrae/` state. | Auto-discovery is an observed prerelease route. `.trae/mcp.json` uses the absolute release launcher. Reopen once after approval, then observe one Skill/command and the core MCP. |
| **TRAE Desktop, Agent window** | Open a local task in the selected workspace. | Use **Settings → MCP → Local → Add → Manually add**. For the project dashboard, export the connector with `node "<install-root>/LazyTrae/launcher.js" --root "<project-root>" mcp --dashboard-only --print-config`. Observe tool discovery in that task. [TRAE MCP setup](https://docs.trae.cn/ide_add-mcp-servers) |
| **Legacy TraeWork** | `node "<install-root>/LazyTrae/launcher.js" --root "<project-root>" init --host legacy-work` is approval-gated and copies 17 Skills to the observed macOS directory or a host-reported `--skills-dir`. | The observed prerelease route accepts the paste-ready JSON printed by `load-check --host legacy-work` in **Settings → MCP**. It is not a documented universal host contract. |
| **TRAE CLI** | Documented package route: local project configuration plus verification gates. | No public universal MCP registration command is assumed. Use the paste-ready JSON from `load-check --host cli` with the selected build's documented/manual MCP settings flow, then start a new session and observe the core MCP. |

For the legacy Work and CLI load-check output, copy only the JSON between
`LAZYTRAE_MCP_JSON_BEGIN` and `LAZYTRAE_MCP_JSON_END`. Do not translate it to
an undocumented CLI command. Pasting the JSON, reloading, and testing are three
separate approval-gated actions.

The historical TraeWork route did not auto-load the project MCP file. The current CN unified TRAE documents project MCP enablement separately; verify the selected build. CLI 2.0 documents TOML configuration, so JSON is a connector description, not TOML to paste verbatim. Linux and Windows Work
locations and behavior are unverified; ask the host for its directory before
using `--skills-dir`. A declaration or load-check is package evidence until the
selected host visibly connects it.

## Stable package commands

The durable `launcher.js` is the stable command. Releases are immutable
commit-addressed bundles; the checkout used to bootstrap them is disposable:

```bash
node "<install-root>/LazyTrae/launcher.js" --root "<project-root>" init --host desktop
node "<install-root>/LazyTrae/launcher.js" --root "<project-root>" load-check --host desktop
```

`lifecycle update` resolves the official ref to a full SHA and stages,
self-tests, and promotes it. If a same-version ref resolves to a different
commit, stop for the printed SHA and require a second invocation with
`--confirm-revision <full-sha>`. Never assume a tag is immutable from its name.

## Verify and remove

```bash
node "<install-root>/LazyTrae/launcher.js" --root "<project-root>" doctor
node "<install-root>/LazyTrae/launcher.js" --root "<project-root>" load-check --host desktop
node "<install-root>/LazyTrae/launcher.js" --root "<project-root>" verify --must-pass
```

These read-only reports cover copied assets and declarations. The installed
package carries the CLI, local MCP implementation, templates, package-local
`LICENSE` and `NOTICE`, and its production dependency closure. They do not
prove discovery, hooks, a running session, or an MCP connection.

## `offboard` protocol

When the user types `offboard`, ask which host and package scope is being
removed. Run `lifecycle offboard` first without `--yes` and present its exact
receipt-owned product-root plan. Only after confirmation may it be repeated
with `--yes`. Preserve modified or
unknown assets, and report package removal separately from observed host
removal. Remove host MCP registrations manually: TraeWork through **Settings
→ MCP**, TRAE CLI through the selected build's documented MCP settings flow,
and the TRAE IDE window through its project MCP UI. Do not assume a universal CLI command.
`lifecycle recover-bootstrap-lock` remains limited to an explicitly verified
lifecycle-owned sibling bootstrap lock or product `staging/`/`locks/` artifact,
and requires `--yes` after that verification; the caller workspace is always
preserved.
For an upgrade rollback, remove only the selected release's exact receipt-owned generated
assets after approval; do not restore an earlier release over user-modified
files. Historical v1.0.3 release evidence is immutable and is not removal
authority.

If `lifecycle status` reports `STALE_RUNTIME` after Node was moved or replaced,
do not edit `active.json` or its receipt. Use a fresh checkout from the
verified official GitHub origin to run the scoped offboard plan and confirmed
removal, then onboard again with the current Node.js LTS runtime. The retained
rollback directory is recovery evidence, not permission to hand-edit the
active release.

## Optional local tooling boundary

Automatic local capability selection is temporary and receipt-owned. It may
use `rg`, `sg`, or a read-only LSP bridge for a selected task, but onboarding,
offboarding, InitDeep, and doctor never enable optional providers. CodeGraph,
Context7, `grep_app`, filesystem, and Playwright require an explicit lifecycle
and approval; they never become proof of host readiness.

## v1.3.0 adaptive context boundary

Automatic selection reads only native current task/loop/session state and keeps
host handling advisory. A complete native identity may produce a bounded
current-task capsule for `handoff --json`, `hook session-start`, or `hook
recover-context`; incomplete or mismatched identity produces no reusable
context. The representative packet is 1,076 bytes from a 7,227-byte native
preimage (85.11% smaller), not a cross-host token or worker claim. Any host
presentation remains `dispatch: presented-to-host` with
`host_execution: not-observed`; proprietary Trae execution is not claimed.

`init` and `sync` promote receipt-owned assets transactionally. They preflight
managed MCP/config conflicts and preserve caller state, evidence, modified,
unknown, and linked bytes; an interruption publishes no partial receipt and a
clean rerun may proceed.

<!-- lazytrae:managed:end:onboarding -->

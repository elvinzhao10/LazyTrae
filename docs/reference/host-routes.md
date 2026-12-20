# Host routes

## 2.0.1 installation and upgrade checklist

1. Select the supported route for your installed TRAE client. Use official host documentation for account configuration.
2. Select an explicitly supplied checksummed local candidate, or an immutable published release. Keep the previous package and its receipt for recovery.
3. Follow the durable lifecycle and native plugin or connector instructions below for the selected host. Keep existing user configuration and project records.
4. Start a fresh native session. Confirm the expected plugin or MCP connector is available. Open a disposable plan in the host browser using the returned local dashboard URL and access key.
5. Confirm project identity and one real workflow. Package readiness, live connector discovery, hosted execution and native browser rendering are separate observations.

TRAE is compatibility-only while hosted account authorization is unavailable. Local CLI installation and MCP initialization remain supported checks.



## Current TRAE product and adapter names — checked 2026-10-30

[Official TRAE documentation](https://docs.trae.cn/enterprise_traecode-and-traework-merged-as-all-new-trae) describes the merged TRAE application with **Agent mode** and **IDE mode**, plus desktop, web and mobile clients. TraeCode and TraeWork are legacy product names. Select the actual mode, region and build before using a package route.

Existing `ide`, `work` and `cli` values are compatibility adapter IDs. `ide` supplies project artifacts for the IDE route; `work` retains the historical Work Skills/manual-MCP handoff and does **not** establish compatibility with the merged Agent mode. Use the merged client's documented configuration and observe the current session before claiming support. `cli` remains the separate TRAE CLI adapter. A version/help probe recognizes current TRAE/TRAE CLI banners but never proves a mode, plugin discovery or readiness. No migration, uninstall, host-setting edit or credential action is performed by this guide.


**Current documentation release: v2.0.1.** Select exactly one independent
host route; package outputs never prove that the selected host discovered or
executed them.

Use exactly one route at a time. **Node.js LTS 24 (recommended) or 22 (supported alternative)** and **Git** are
recommended for new installs. The lifecycle also accepts Node.js LTS 20 for compatibility. Bootstrap with `lifecycle onboard` only from the verified official
origin `https://github.com/elvinzhao10/LazyTrae.git`, then use
`node "<install-root>/LazyTrae/launcher.js"`. `lifecycle update`,
`lifecycle status`, and plan-first `lifecycle offboard` operate on
`LazyTrae/{active.json,launcher.js,releases/,receipts/,rollback/,staging/,locks/}`.
The bootstrap checkout may be deleted after promotion.

The default install root is `~/Library/Application Support/LazySeries` on
macOS, `${XDG_DATA_HOME:-~/.local/share}/lazyseries` on Linux, and
`%LOCALAPPDATA%\LazySeries` on Windows. A moved same-version tag requires
`--confirm-revision <full-sha>`. If Node changes, use a fresh verified checkout
for scoped offboard and re-onboard rather than editing receipts. These package
operations never prove a host: **HOST READINESS: PENDING** until observation.

For installation, use the durable release selected by `lifecycle status`. Give the agent
`https://github.com/elvinzhao10/LazyTrae`, and type `onboard`. The agent detects
or asks for the host, runs safe package checks, and reports package readiness
before any host-managed mutation.

Every host handoff is one action: after explicit approval, give one exact GUI
or host action and wait. After the user responds, inspect the app with
Computer Use. If Computer Use is unavailable, a user-pasted verbatim status or
screenshot is observed evidence. If a reload or new session is needed, issue
it as the next single action and wait again. Verify one real Skill/command and
every expected MCP connection, then report **package readiness** and **host
readiness** as separate fields. Without observation, **HOST READINESS:
PENDING**.

Use three availability labels. The release launcher and generated artifacts
are the **documented package route**. The supplied macOS IDE/Work findings are
an **observed prerelease route**, not a universal host contract. A selected
session remains **HOST READINESS: PENDING** until observed.
The public TRAE CLI 2.0 build 0.221.0 passed native MCP registration and
one-tool discovery in an isolated profile. A signed-in model turn remains open.

| Host | Package artifact (safe local work) | One-action handoff and expected observation |
| --- | --- | --- |
| **TRAE Desktop, IDE window** (`desktop`; alias `ide`, legacy TraeCode) | Documented package route: `init --host desktop` copies project assets. `.trae/mcp.json` is generated with `command: node`, the absolute release launcher, and the project root. | Auto-discovery is an observed prerelease route. After approval, reopen the project and verify one Skill/command plus the core MCP. |
| **TRAE Desktop, Agent window** | Use a local task in the target workspace. | Export the project-bound dashboard using the release launcher with `mcp --dashboard-only --print-config`. Register it in **Settings → MCP → Local → Add → Manually add**. Verify discovery in the selected task. |
| **Legacy TraeWork** (`legacy-work`; alias `work`) | Approval-gated Skills copy/import uses the observed macOS directory or a host-reported `--skills-dir`. | The observed prerelease route accepts the JSON printed by `load-check --host work` in **Settings → MCP**. Paste only after approval, reload later, then observe one Skill plus the core MCP. |
| **TRAE CLI** (`cli`; legacy TraeCode CLI) | `init --host cli` writes project assets and the full connector. A trusted workspace can discover it directly. | For dashboard-only use in a fresh workspace, run `project init`, export the scoped connector, and register it with `mcp add-json NAME JSON`. Confirm registration with `mcp get NAME --json` and inspect tools in `/mcp`. |

## v1.1 generator, profile, and probe limits

`traecli-candidate generate` creates receipt-owned `.traecli/` candidate
assets. The generator is inert and configuration-only: it does not discover a
TraeCode CLI host, register an MCP, execute a candidate, publish to a marketplace,
or install anything. A candidate run remains pending unless an exact,
fingerprinted probe fixture proves the selected structured runner, current
session, and current worktree.

For TraeWork, select `--client desktop|web|mobile` separately from
`--execution local|cloud`. Only `--client desktop --execution local` can use a
local skills directory, local Git worktree, host executable, and bounded
fingerprinted probe. The other combinations emit descriptors only. They do not
upload, synchronize to a cloud service, open an account, log in, or use
credentials.

`host-probe` runs bounded `--version` and `--help` introspection in a
credential-free environment. It reports build-specific probe evidence, never
host discovery or readiness. Current v2 writers retain `host_readiness:
pending` until current probe, registration, session, MCP, and observation
evidence agree. Historical v1 evidence is read-only and cannot become an
active writer or a readiness promotion.

The v2 writer boundary is defined by the checked-in
[capability-readiness contract](../../lazytrae-plugin/packages/cli/contracts/lazyseries-capability-readiness.v2.json);
the contract is package validation, not host evidence.

## Local command and package checks

Use the stable durable launcher, never a source, PATH, or global lookup:

```text
node "<install-root>/LazyTrae/launcher.js" --root "<project-root>" <command>
```

Run only `init --host desktop|cli`, `sync`, `load-check --host <host>`, and
`doctor` before approval. These inspect or write the selected project and do
not enable optional providers, alter credentials, or mutate host settings. For
TraeWork, `init --host work` is itself host-managed because it copies Skills;
ask first. The generated project declaration is the TraeCode artifact; TraeWork still requires a manual connector.

For Work and CLI, copy only the JSON printed between
`LAZYTRAE_MCP_JSON_BEGIN` and `LAZYTRAE_MCP_JSON_END`. The relevant commands
are `load-check --host work` and `load-check --host cli`. Paste the Work JSON
in **Settings → MCP**. For the tested CLI 2.0 build, pass the selected entry
under `mcpServers` to `traecli mcp add-json NAME JSON`. Use the host's MCP
settings for builds without that subcommand. No public universal MCP registration
command is assumed.

## Troubleshooting the handoff

- **Missing durable launcher:** stop. Use a fresh checkout from the verified
  origin to inspect or re-onboard only the scoped product; never substitute a
  source-relative, PATH, or global command.
- **Work Skills absent:** `sync` cannot install the host's Skills copy. Ask for
  approval, then use the absolute launcher with `init --host work` as the next
  single action.
- **MCP form rejects command fields:** use only the JSON between the printed
  markers. Do not hand-convert it or assume a CLI registration command.
- **Package green, host pending:** reload or start a new session as one action,
  then observe one real Skill/command and the core MCP. A prior initialize
  receipt remains historical evidence, not a live connection.

## Minimal live-test prompt

After the approved setup and required reload/new session, send:

> Use one loaded LazyTrae Skill or command for a harmless read-only project
> check, then call one `lazytrae` core MCP tool. Report the host/build, what was
> actually observed, the core MCP status and tool count, any exact error, and
> package readiness separately from host readiness. Do not infer from files.

The core server exposes 18 tools after a host connects it. Init and sync omit
transportless placeholders from the live declaration. Optional providers
appear only after explicit setup.

## Boundary and safe removal

Package checks validate copied files, declarations, and local contracts. They
do not prove host discovery, hook execution, a running session, or an MCP
connection. Project uninstall removes only exact receipt-owned assets and
never guesses or removes host registrations. Remove the Work connector in
**Settings → MCP**, the CLI registration through the selected build's
documented MCP settings flow, and the IDE declaration through the host UI after
package removal; record the package result separately from the observed host
result.

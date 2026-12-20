# lazytrae-ai

The current package version is v2.0.1; TRAE remains compatibility-only until fresh-session hosted authorization and native-host activation can be observed. Current CN documentation describes unified TRAE with Agent and IDE modes; the package retains version-specific adapters. The source repository audit is `docs/reference/platform-status-2026-10-27.md`.

LazyTrae CLI — Trae-native workflow installer and runtime.

The 2.0.1 package keeps automatic selection native and host handling
advisory: a complete current task/loop/session identity may form a bounded
context capsule, but `presented-to-host` remains `not-observed` until a real
Trae session is observed. Init and sync preflight managed conflicts and retain
caller-owned or modified bytes.

This CLI belongs to the LazyTrae learning project. It is
primarily inspired by LazyCodex. Its package-local [NOTICE](NOTICE) records
the LazyCodex and OmO upstream attribution; it is an independent implementation
and does not require LazyCodex or OmO at runtime. Release archive QA is performed
on macOS, and CI also checks package behavior on Ubuntu; neither establishes
activation in a Trae host.
Its self-contained CLI tarball carries the CLI, local MCP implementation,
templates, package-local `LICENSE` and `NOTICE`, and its production dependency
closure; a cold offline install checks that artifact without asserting host
discovery or an MCP connection.

**Node.js LTS 24 (recommended) or 22 (supported alternative)** and **Git** are
recommended for new installs. The lifecycle also accepts Node.js LTS 20 for compatibility. Bootstrap `lifecycle onboard` only from
`https://github.com/elvinzhao10/LazyTrae.git`. After
promotion, invoke `node "<install-root>/LazyTrae/launcher.js"` from any
project. The source checkout may be deleted. `lifecycle update`, `lifecycle
status`, `recover-bootstrap-lock`, and plan-first `lifecycle offboard` manage
`LazyTrae/{active.json,launcher.js,releases/,receipts/,rollback/,staging/,locks/}`.
A moved same-version ref requires `--confirm-revision <full-sha>`; stale runtime
recovery is scoped offboard/re-onboard. `--yes` is accepted only for the
explicitly confirmed `lifecycle offboard` and `lifecycle recover-bootstrap-lock`
actions. Package checks leave **HOST READINESS: PENDING** without current
observation.

## Commands

For one-shot TRAE CLI 2.0 tasks, `traecli-exec` accepts `--ephemeral` to
skip saving the native session and `--output-schema <file>` to constrain
the final response. Use `--check` to confirm the selected binary supports
the requested options. The prompt and native JSONL still flow through
stdin and stdout.

```bash
# Keep both paths absolute; this array prevents PATH/global command lookup.
LOCAL_LAZYTRAE=(node "<install-root>/LazyTrae/launcher.js" --root "<project-root>")

# Project-local package commands.
"${LOCAL_LAZYTRAE[@]}" init --host desktop
"${LOCAL_LAZYTRAE[@]}" load-check --host desktop
"${LOCAL_LAZYTRAE[@]}" doctor
"${LOCAL_LAZYTRAE[@]}" sync
"${LOCAL_LAZYTRAE[@]}" verify --must-pass

# Durable lifecycle commands use their own subcommand and arguments.
node "<verified-source-root>/lazytrae-plugin/packages/cli/bin/lazytrae.js" \
  lifecycle onboard --source https://github.com/elvinzhao10/LazyTrae \
  --install-root "<install-root>" --project "<project-root>" --json
node "<install-root>/LazyTrae/launcher.js" lifecycle status \
  --install-root "<install-root>" --project "<project-root>" --json
node "<install-root>/LazyTrae/launcher.js" lifecycle update \
  --source https://github.com/elvinzhao10/LazyTrae \
  --install-root "<install-root>" --project "<project-root>" --json
node "<install-root>/LazyTrae/launcher.js" lifecycle offboard \
  --install-root "<install-root>" --project "<project-root>" --json

# Recovery is confirmation-gated; pass --yes only after verifying the stale,
# lifecycle-owned sibling bootstrap lock named by the status report.
node "<install-root>/LazyTrae/launcher.js" lifecycle recover-bootstrap-lock \
  --install-root "<install-root>" --project "<project-root>" --yes --json

# Remove only receipt-owned project assets after the lifecycle plan is confirmed.
"${LOCAL_LAZYTRAE[@]}" uninstall --yes
"${LOCAL_LAZYTRAE[@]}" work status
"${LOCAL_LAZYTRAE[@]}" work uninstall

# Optional explicit lifecycle commands remain task- and approval-gated.
"${LOCAL_LAZYTRAE[@]}" tooling lsp-status --target "/absolute/project" --tooling-root "/absolute/lazytrae-lsp"
"${LOCAL_LAZYTRAE[@]}" tooling codegraph-doctor --target "/absolute/project" --tooling-root "/absolute/lazytrae-codegraph"
"${LOCAL_LAZYTRAE[@]}" tooling remote-status
```

The bootstrap source is transport only; after promotion, `launcher.js` is the
durable command. A lifecycle collision preserves the caller workspace. Only an
explicitly verified lifecycle-owned sibling bootstrap lock or product
`staging/`/`locks/` artifact may be recovered.

## Managed LSP bridge

The optional LSP bridge is separate from the local core MCP server; that server
retains its 15-tool contract. It detects an existing project or host provider
before provisioning a package-owned fallback. Only JavaScript/TypeScript
(`typescript-language-server@5.3.0` with `typescript@6.0.3`) and Python
(`basedpyright@1.39.10`) are supported. TypeScript requires Node 20 or later.
The bridge exposes only advertised read-only definitions, references, symbols,
hover, and diagnostics operations. It rejects rename requests and uses an
explicit receipt-owned tooling root, so it never changes the target project's
source, manifest, lockfile, or global tools.

## Tool-selection ladder

Use `rg` for exact local text/file search and `sg` for syntax-aware structural
search. Use the separate LSP bridge for semantic navigation, CodeGraph for an
explicit architecture/dependency question on a prepared large repository,
Context7 for current library documentation, and `grep_app` for explicit public
code examples when local evidence is insufficient. Use `lazytrae tooling verify`
to discover project-native lint/typecheck/test/build commands; it runs none
until the caller gives `--run <selection>`.

## Host-scoped model routing

Propose delegation and any model switch in the plan, and remind the user of
the quality, latency, and cost tradeoff. If the plan is silent, subagents keep
the current model across retries. Use the local advisory helper once at task
start; `--allow-switch` applies only after the plan explicitly enables it:

```bash
lazytrae model-route --host trae-ide --task implementation --risk high \
  --failed-attempts 0 --catalog /absolute/path/safe-model-catalog.json
lazytrae model-route --host trae-ide --task review --catalog /absolute/path/safe-model-catalog.json \
  --allow-switch --model configured-builtin-42
lazytrae model-route --host trae-cli --task mechanical --list
```

`--host` is one of `trae-ide`, `trae-work`, or `trae-cli`; `--task` is one of
`mechanical`, `implementation`, `architecture`, `review`, `security`, or
`visual`. `--risk high` and `--failed-attempts N` can raise the recommended
tier. A catalog contains caller-supplied safe model identifiers and origin
metadata only: never provider URLs, credentials, or costs.

The helper does not select a host model, change host configuration, run a
model, or calculate billing. For TraeCode, only a catalog entry declared as a
configured built-in with `subagentSupported: true` can be recommended for
supported subagent frontmatter; custom models remain main-session-only.
TraeWork and TraeCode CLI output manual main-session guidance until a native
selection contract is observed. A local
`traecli models --json` result of `[]` is an empty active configuration, not a
global list of unavailable models.

## Optional CodeGraph bridge

CodeGraph is a separate optional MCP process, never an extra LazyTrae internal tool. `lazytrae tooling codegraph-doctor` recommends it only when the target has at least 500 supported source files or 100,000 supported source lines. It never starts CodeGraph, downloads anything, or creates `.codegraph/`. `codegraph-install` pins `@colbymchenry/codegraph@1.6.0` in an explicit empty LazyTrae-owned tooling root with package scripts disabled. `codegraph-init` is an explicit caller action that creates or refreshes the project index with telemetry disabled and all runtime state contained in that tooling root; it never claims ownership of or removes the project `.codegraph/` directory. `codegraph-enable` proves that index before adding the managed `lazytrae codegraph ...` MCP entry. `sync` preserves that managed entry and caller MCP entries. The bridge invokes only `codegraph init` and `codegraph serve --mcp`; it never calls CodeGraph's agent-install, uninstall, upgrade, or provisioning commands. `codegraph-uninstall` removes only an unmodified receipt-owned tooling root and never removes a project `.codegraph/` directory.

## Automatic capabilities and persistent compatibility

Automatic capability routing selects providers through the bundled contract. It
may use safe local tools from the private receipt-owned toolpack for one task,
then tears them down without changing `.trae/mcp.json`, project tooling state,
dependencies, lockfiles, or host MCP settings. Provider requests carry only a
sanitized bounded query; provider output is untrusted. Metered services require
an explicit bounded budget, while CodeGraph and Playwright require approval.
Authenticated browser work, forms, external writes, purchases, destructive
actions, and secret reads always prompt.

`lazytrae tooling enable <capability>` is deliberately different: it is the
explicit, persistent compatibility path. It writes a namespaced `lazytrae_*`
MCP selection only when the operator requests it. Onboarding and InitDeep copy
package-owned skills, commands, rules, hooks, agents, and the single core MCP
declaration only; they never enable or register optional remote services.

## Optional remote MCP capabilities

Context7 and `grep_app` are disabled by default. `lazytrae tooling enable context7` adds a managed, endpoint-only `lazytrae_context7` entry for `https://mcp.context7.com/mcp`; `lazytrae tooling enable grep_app` adds the experimental, unpinned `lazytrae_grep_app` entry for `https://mcp.grep.app`. `sync` preserves both selections and unrelated caller MCP entries. Neither normal install, InitDeep, doctor, nor status contacts either service. Credentials are never accepted as raw values or written to project state. Use `lazytrae providers configure --provider <id> --credential-ref env:NAME` for an opaque reference; status output never reveals its value. Use `tooling disable` to remove only the corresponding LazyTrae-managed entry.

## Onboard

For installation, open or link the durable release selected by `lifecycle status` in the selected Trae host. Give the agent
`https://github.com/elvinzhao10/LazyTrae`, and type `onboard`. The setup guide
asks whether you are using TRAE Desktop (Agent or IDE window), TRAE CLI, or an older TraeWork installation, and uses the stable durable
launcher, never PATH/global lookup:

```text
node "<install-root>/LazyTrae/launcher.js" --root "<project-root>" <command>
```

It runs only safe package checks and project-local setup first. **Package
readiness** is reported separately from **host readiness**. Before a TraeWork
Skills copy, Settings → MCP connector, or TRAE CLI registration, ask for
approval. Then give one exact host action and wait; after the user responds,
inspect the app with Computer Use. A reload/new session is a separate action.
Verify one real Skill/command and the expected `lazytrae` core MCP connection;
without that observation, host readiness remains pending.

Availability labels are evidence boundaries: the launcher and generated
configuration are the **documented package route**; supplied macOS IDE/Work
observations are an **observed prerelease route**; and the current surface
remains **HOST READINESS: PENDING** until observed. For Work, run `load-check
--host work`; for CLI, run `load-check --host cli`. Copy only the JSON between
`LAZYTRAE_MCP_JSON_BEGIN` and `LAZYTRAE_MCP_JSON_END`. After approval, paste
it into Work's **Settings → MCP** or the selected CLI build's
documented/manual MCP settings flow. No public universal MCP registration
command is assumed. The supplied QA could not access TRAE CLI, so its live-host
route remains explicitly unverified.

For the unified app, use `init --host desktop`. Verify project-level
MCP in the IDE window. In the Agent window, use **Settings → MCP → Local
→ Add → Manually add** for the project-bound dashboard connector. Export
it using the release launcher with `mcp --dashboard-only --print-config`.
Use `--host legacy-work` only with the older TraeWork app.
[TRAE MCP configuration](https://docs.trae.cn/ide_add-mcp-servers)

## Compact execution evidence

The installed workflow templates use a short fixed execution contract plus a
task-specific delta and artifact references. Before work, capture
`git status --short` and owned-path state read-only; convert plan checks to
safe argv and validate each one time. Shell operators, mutating Git or
dependency commands, remote actions, and approval-gated commands are not safe
plan checks.

For a completion report, the active task id, execution revision, every
criterion, and each artifact reference must match. A criterion marked runtime
also records an entrypoint and a real before/after state transition. A lost
conversational result is recoverable only from that complete report. Review
retains unaffected PASS results, reruns only failed/missing/stale/input-affected
lanes, and still requires current PASS from goal, QA, code, security, and
context lanes. Context projections redact secret-bearing free text; a stale
`active_goal_id` is rejected before checkpoint mutation.

This will:
- Detect repo root (finds `.git`)
- Create directory structure: `.trae/`, `.lazytrae/`
- Copy all templates (rules, skills, commands, agents)
- Merge managed blocks into `AGENTS.md` without overwriting user content
- Add `.gitignore` entries for runtime state

For TraeWork, invoke the absolute release-owned launcher with `work install`
after selecting the package. It copies the bundled `lazy-*` skills to
`~/.trae-cn/skills/` on macOS. That built-in location is the only documented
and tested host default; reload/discovery must still be confirmed manually.
TraeWork has no global command registry, and MCP still must be registered
manually in **Settings → MCP** using the package's `mcp` entry. Linux and
Windows locations are unverified; pass `--skills-dir` only after the host
reports the directory.

## Uninstall safely

The absolute release-owned launcher with `uninstall --yes` removes only project
files that still exactly match the bundled templates. It preserves modified or
unknown files in `.trae/` and `.lazytrae/`, all normal runtime data under
`.lazytrae/state/`, `.lazytrae/evidence/`, `.lazytrae/plans/`,
`.lazytrae/loop/`, and files in foreign or legacy namespaces. `--soft` removes
verified `.trae/` assets only. `--purge-state` additionally removes only exact
bundled runtime template files; it never recursively deletes a runtime
directory. `--soft` and `--purge-state` cannot be combined.

For TraeWork on macOS, invoke the same launcher with `work uninstall`; it
removes only manifest-listed `lazy-*` skills whose sole `SKILL.md` still
exactly matches the bundled contents. It refuses symlinks and hard links, and
preserves edited or nonempty skill directories. Linux and Windows locations
and host behavior are unverified; pass a directory reported by TraeWork with
`--skills-dir` only after manually confirming it. Remove the package MCP entry
yourself in **Settings → MCP**.

For TraeCode, invoke the release-owned launcher with `uninstall --yes`, then
remove or disable the local core server in the IDE's MCP settings if you added
one separately. For TraeCode CLI, remove the server through the selected build's
documented MCP settings flow; uninstalling project files never changes CLI
registration. No global command is required; if one was installed separately,
remove it through the package manager that installed it.

## What Gets Installed

| Path | Purpose |
|------|---------|
| `.trae/rules/lazytrae.md` | Project-level LazyTrae behavioral rules |
| `.trae/skills/*/SKILL.md` | 17 workflow skills (init-deep, ulw-plan, start-work, etc.) |
| `.trae/commands/*.md` | 9 slash command definitions |
| `.trae/agents/*.md` | 11 custom agent role definitions |
| `.trae/hooks.json` | Five configured events referencing eight hook scripts |
| `.trae/mcp.json` | One executable core MCP declaration by default. The `lazytrae` declaration exposes 18 tools when connected. Optional providers require explicit selection. |
| `.lazytrae/config.json` | LazyTrae configuration |
| `.lazytrae/state/` | Durable runtime state (boulder, active-loop, sessions) |
| `.lazytrae/schemas/` | JSON schemas for state validation |
| `.lazytrae/evidence/` | Evidence templates for verification gates |
| `.lazytrae/plans/` | Plan files |
| `.lazytrae/loop/` | Per-run loop artifacts |

## License

This package is distributed under the [MIT License](LICENSE). Attribution and
third-party notices are in the package-local [NOTICE](NOTICE).

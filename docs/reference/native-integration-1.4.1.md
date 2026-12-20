# LazyTrae 1.4.1 native integration

Release 1.4.1: 2026-11-01. The maintainer authorized final audit and publication; published tags and release assets are the distribution authority.

The current TRAE combines Agent and IDE modes. Use `--host desktop` to prepare the unified app's local project assets in
`.trae`. The package retains `ide` as a desktop alias and `work` as an
alias for `legacy-work`. The separate CLI uses `--host cli`. Hooks remain advisory in this adapter.

## Native versus portable behavior

The app owns plugin discovery, native tools, user settings, model/provider selection, permissions and live sessions. This package contributes the appropriate manifests/project assets and bridges. The shared local dashboard, verification and run ledger remain package capabilities; a working browser fallback is not native embedding. Do not start a parallel loop/scheduler or copy host settings into package state. Simple requests stay direct.

## Current host versions

On December 15, the China Apple Silicon download feed listed 3.4.36
(build 2.3.118016) and the international feed listed 3.6.24
(build 2.3.106769). TRAE published CN 3.4.37 release notes including fixes
for browser traversal and stale tool responses when sessions resume.
Record the version reported by the actual desktop build before testing.
Installed CN 3.4.33 switched from IDE to Agent. The staged 3.4.33 build
restored a plan in IDE Preview while signed out.
[CN desktop feed](https://api.trae.cn/icube/api/v1/native/version/trae/cn/latest) ·
[International desktop feed](https://icube-normal.trae.ai/icube/api/v1/native/version/trae/latest) ·
[CN 3.4.37 release notes](https://forum.trae.cn/t/topic/613522)

TRAE CLI 2.0 is the product generation. Its public and Enterprise build
numbers were 0.221.0 and 0.221.0-tob on December 9, 2026. Its `-p` flag
selects a profile. [CLI migration](https://docs.trae.cn/cli_upgrade-trae-cli) ·
[Public stable feed](https://lf-cdn.trae.com.cn/obj/trae-com-cn/trae-cli/v2/public/stable/latest.json) ·
[Enterprise feed](https://lf-cdn.trae.com.cn/obj/trae-com-cn/trae-cli/v2/latest.json)

## TRAE Enterprise hooks and usage

TRAE CN Enterprise documents managed HTTP hooks with repository and branch
fields for eligible single-repository sessions. Its tenant statistics API
reports next-day conversational usage keyed by a Hook session ID and
requires `statistics:read`. These capabilities are documented upstream.
LazyTrae's package hooks are local and advisory. Their output does not
establish native Enterprise hook delivery or token usage.
[Enterprise release notes](https://docs.trae.cn/enterprise_release-notes) ·
[Hook payload](https://docs.trae.cn/enterprise_hook-configuration-reference) ·
[Usage by Hook session](https://docs.trae.cn/enterprise_query-usage-details-by-hook-session-id)

## Coordinate work in unified TRAE

The desktop preparation installs project subagents under `.trae/agents`.
The built-in Agent calls them and owns dispatch and integration. Each
role declares its applicable tools. Read-only discovery and advisory roles
can read and search. Implementation roles can edit and run focused
checks. A planner can write its plan artifact within the host's approvals.
Subagents return revised inputs and new work to the lead for dispatch.

In the Agent window, use the native Worktree task route for independent
changes that need separate branches. Independent analysis can use local
tasks and exchange artifact references through the lead. Confirm the
selected workspace before opening the dashboard from a Worktree or SSH
task. [Project Subagents](https://docs.trae.cn/ide_subagents) · [Agent window](https://docs.trae.cn/ide_get-started-with-the-agent-window) · [Worktree tasks](https://docs.trae.cn/ide_worktree)

If the user selects the gradually rolling out CN **Agent Team** mode and
the signed-in app offers it, give its Super Assistant the outcome, approved
cloud inputs, reusable role boundaries, and acceptance criteria. Reuse a
permitted Agent Flow for repeatable steps, with stage handoffs and any
user-selected confirmation points. Use TRAE's reported results when
recording a handoff. The current repository connection supports GitHub.
Project subagents, Local MCP, and the loopback dashboard belong to the
local workspace routes. Live Agent Team access and handoff remain to be
verified. [Agent Team announcement](https://forum.trae.cn/t/topic/612649) ·
[Rollout and repository support](https://forum.trae.cn/t/topic/612674/19) ·
[MCP scope](https://docs.trae.cn/ide_add-mcp-servers)

## Run a prompt through native TRAE CLI 2.0

Select a trusted TRAE CLI executable and its SHA-256. From the intended
workspace, pass the prompt on stdin:

```bash
printf '%s\n' 'Summarize the design decisions in this workspace.' |
  lazytrae traecli-exec --executable "<absolute-traecli-path>" \
    --expected-sha256 "<sha256>"
```

Use `--check` to confirm the selected executable's supported options
without submitting a task. The route streams native JSONL on stdout and
returns the native exit status. Use `--profile <name>` to select a native
profile. The default sandbox is `read-only`. Use `--sandbox workspace-write`
when the task requires edits. Use `--skip-git-repo-check` for an artifact
workspace outside Git. TRAE owns account authorization, approval policies,
project trust and session state. JSONL telemetry is passed through in the
host's own format. For a one-shot task, `--ephemeral` skips saving a TRAE
session. Use `--output-schema <file>` when the final response needs to
match a JSON Schema. A relative schema path resolves from the selected
workspace. The JSONL event stream retains its native format.
This route reports CLI execution only, and completion
proof remains with the workflow verifier. [Native exec options](https://docs.trae.cn/cli_command-line-parameters)

## Open the dashboard in the browser

From the initialized project, run `lazytrae dashboard open`. The default
uses the active native run when available. To open the project overview
while that run remains active, use `lazytrae dashboard open --project-only`
or call the `lazytrae.dashboard` MCP tool with `"project_only": true`.
Use the same selector on `status` and `stop` for that project service.
The open response includes the loopback URL, the protected credential
file path, and `browser_routes`.

When the host negotiates MCP Apps, `lazytrae.open_dashboard` starts the
same dashboard and displays its address in a chat card. The card receives
only the loopback address, project or run scope, and the protected access-key
file's location relative to the opened workspace. That location stays bound
to the displayed dashboard when a new run starts. Read the file locally and
paste the key into the dashboard's Connect form; keep the key out of chat.
In the Agent window, paste the card's address
into **Tool Panel → Browser**. The card offers a link button when the host
advertises support. [TRAE desktop release notes](https://docs.trae.cn/ide_changelog)

- **TRAE desktop.** If TRAE opens in the Agent window, select **Open TRAE IDE**
  to reach the IDE in the same app. Select **Preview** in the activity bar and
  paste the full URL. IDE Preview worked while signed out on CN 3.4.32
  and the staged CN 3.4.33. The installed CN 3.4.33 signed-out Agent start
  screen had no Tool Panel Browser and its panel shortcut had no effect.
  In an Agent task with the panel available, open **Tool Panel → Browser**. In
  the IDE window, switch to **SOLO** and open **Tool Panel → Browser**.
  Paste the full URL into the Browser address bar. The macOS shortcut for
  the SOLO tool panel is `Option+Command+/`. [CN Agent window](https://docs.trae.cn/ide_get-started-with-the-agent-window) · [CN SOLO tool panel](https://docs.trae.cn/ide_tool-panel) · [International SOLO walkthrough](https://note.com/trae/n/nb9fef5dcd153?hl=en)
- **TRAE Browser Use.** In a desktop task with built-in Browser Use already
  available on the dashboard machine, ask the Agent to open the returned URL
  and stop at Connect. Enter the access key yourself. The Chat agent and
  tasks without same-machine browser access use the appropriate manual route.
  [TRAE Browser Use](https://docs.trae.cn/ide_browser-use)
- **TRAE web and CLI.** Open the returned URL in a browser on the machine
  running the dashboard. Use the same route when a desktop panel cannot
  reach the loopback address.

CN 3.4.32 and 3.4.33 IDE Preview restored an authenticated dashboard after
reopening its URL. Protocol tests cover launcher negotiation and startup.
Signed-in Agent Local MCP discovery, card rendering, and its Tool Panel
Browser remain open.

For trusted workspaces with a qualifying IDE probe, LazyTrae generates
version 1 Hook groups with commands relative to the documented Hook
working directory. TRAE owns Hook activation and permissions. LazyTrae's
Hook scripts supply advisory observations.
[TRAE Hook reference](https://docs.trae.cn/ide_hook-configuration-reference)

Read the protected access key locally and paste it into the dashboard's
Connect form. Keep the key out of URL parameters, conversation transcripts,
and screenshots.

## Register only the dashboard tool

For a workspace that needs the dashboard without the planning, evidence,
and code-navigation tools, generate a project-bound stdio declaration:

```bash
lazytrae --root "/absolute/path/to/project" mcp --dashboard-only --print-config
```

For the TRAE IDE window, merge the `lazytrae-dashboard` entry into the selected
project's `.trae/mcp.json` and use the project's MCP setting to review
and enable discovery. The exported server exposes only
`lazytrae.dashboard`. Choose either the standard or dashboard-only
registration in the same workspace to avoid duplicate tools.
[TRAE project MCP](https://docs.trae.cn/ide_add-mcp-servers)

For the TRAE Agent window, open **Settings → MCP**, choose **Local**,
and select **Add → Manually add**. Paste the generated declaration and
verify tool discovery in a local task. The Agent window also offers a
Cloud environment. A connector bound to a local project belongs in Local.
[TRAE Agent MCP settings](https://docs.trae.cn/ide_add-mcp-servers)


A trusted TRAE CLI 2.0 workspace can discover the full project connector
from `.trae/mcp.json`. For a fresh dashboard-only workspace, use
`lazytrae project init` before exporting the scoped connector. A workspace
that already declares the full connector can discover both entries.

For manual registration, `traecli mcp add-json NAME JSON` takes the single
server object under `mcpServers.lazytrae-dashboard`. Register it with a
project-specific name because native CLI MCP entries live in the CLI's
configuration. The entry's absolute `--root` keeps it on the chosen
project. Use `traecli mcp get NAME --json` to check registration and
`/mcp` in a native session to check tool discovery. The initializer
receipt used to attest the full LazyTrae toolset belongs to the standard
server.

TRAE documents a shared IDE Agent budget of 40 MCP tools and 8,000
description characters. Start with the dashboard export when the task only
needs to open or manage the dashboard. Use the full connector for workflow
tools. [TRAE MCP tool limits](https://docs.trae.cn/ide_troubleshoot-mcp-server-related-issues)
[TRAE CLI commands](https://docs.trae.cn/cli_command-line-parameters) ·
[TRAE CLI MCP tools](https://docs.trae.cn/cli_tools-and-extensions?lang=zh)

## Acceptance and release gates

- Package: version classification, load/contract checks, relevant adapter regressions and extracted-archive validation.
- Host: record exact client/build/route, verify one command/Skill, roles/hooks as applicable and six project-bound MCP connections. These model-driven tests remain deferred; absent evidence stays pending.
- Release: green CI at the exact PR head, matching 1.4.1 runtime/manifests, self-contained archives and recorded digests. After maintainer authorization, merge the verified head, tag the merged revision, run the gated release workflow and verify the published asset. Keep auto-merge disabled and do not bypass failed gates.

See [platform audit](platform-status-2026-10-30.md) for first-party documentation, build distinctions and known limits; [host capability matrix](../10-host-capability-matrix.md) for route-specific contracts; and [release notes](../../RELEASE_NOTES.md) for the complete combined scope. Historical dated records retain their original version and observations.

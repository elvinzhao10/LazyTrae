# MCP inventory

The base `.trae/mcp.json` is an installation declaration. It becomes usable
only after the relevant Trae host starts and connects the core server.

## Base declarations

The only default declaration is the executable `lazytrae` core server.
Init and sync remove exact older LazyTrae placeholder entries while preserving
caller-owned entries. Supported optional persistent selections use explicit
`lazytrae tooling enable <capability>` commands and create managed namespaced
servers; they are not enabled by installation, doctor, or automatic routing.

## Core tool inventory

After a host connection, the core exposes 18 tools: active-plan, Boulder
status, next-task, evidence recording, task completion, blocker, review,
handoff, parity, symbol search, reference search, definition lookup,
diagnostics, documentation lookup, dependency graph,
`lazytrae.dashboard`, `lazytrae.project`, and `lazytrae.visualize`. These are local
state/evidence/context tools; their presence does not prove an external
provider is enabled.

Read [MCP lifecycle](../07b-mcp-lifecycle.md) for the order of operations.

## Tool groups and handler boundary

The core's 18 tools are intentionally grouped by local responsibility:

| Group | Tools | Handler/data boundary |
| --- | --- | --- |
| Plan/state reads | active plan, Boulder status, next task, parity status | Reads `.lazytrae` state through `state-access.js`; absence is local state information, not host failure. |
| Evidence/state writes | record evidence, mark task done, add blocker, request review | Uses runtime path boundary, atomic writes, and evidence checks before changing local state. |
| Workflow output | generate handoff | Produces a project-local handoff from existing state/evidence. |
| Local context | symbol search, find references, goto definition, diagnostics, docs lookup, dependency graph | Heuristic/local context helpers; availability does not imply an external provider is enabled. |
| Dashboard | `lazytrae.dashboard` (start/open/status/stop/snapshot/context) | Delegates to the installed checked CLI route for the owned loopback browser service and read-only native task context. It does not execute tasks. |
| Project record | `lazytrae.project` (read/context/command), `lazytrae.visualize` | Delegates to the same installed CLI route for the strictly opt-in persistent project record. It never initializes a project and returns a typed not-initialized hint before `lazytrae project init`. It does not schedule or verify work. |

`packages/mcp/src/index.js` owns protocol dispatch. `tools.js` maps a namespaced tool name to a split handler module. `state-access.js` derives the repository root and constrains writes to `.lazytrae`; its runtime safe-write layer writes a temporary sibling then atomically renames where permitted. The CLI's `mcp` command launches this packaged implementation, so the server does not require a source checkout after installation.

## Managed optional entries

An explicit `tooling enable <capability>` creates a LazyTrae-managed,
namespaced optional entry in an initialized project. Provider accounts,
credentials, and connection status remain in the host.

## Canvas publication

In the full profile, the native visualization tool saves a single titled widget through the registered source command. Dashboard-only connector exports still expose only the browser service. Use the [workflow guide](workflows-2.0.0.md) for examples.

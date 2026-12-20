#!/usr/bin/env bash
# LazyTrae v2.0.0 — UserPromptSubmit hook
# Detects ulw/ultrawork keywords, ulw-loop steering, and context-pressure markers.
# Detect ultrawork triggers, ulw-loop steering, and rule reinjection needs.
# Always exits 0 — never blocks a session.

set -euo pipefail

adaptive_suppress_legacy="${LAZYTRAE_ADAPTIVE_SUPPRESS_LEGACY:-0}"
fallback='{"lazytraeAdaptive":{"version":1,"kind":"workflow-decision","mode":null,"stages":[],"responsibilities":[],"capabilityClasses":[],"verificationLevel":null,"approval":{"requiredClasses":[],"status":"not-required"},"workflowSurfaces":[],"hostQualification":"degraded","dispatch":"blocked:host-unverified","hostExecution":"not-observed","persistence":"skipped:no-runtime","requestDigest":null,"continuation":{"status":"fresh"}}}'
malformed_fallback='{"lazytraeAdaptive":{"version":1,"kind":"workflow-decision","mode":null,"stages":[],"responsibilities":[],"capabilityClasses":[],"verificationLevel":null,"approval":{"requiredClasses":[],"status":"not-required"},"workflowSurfaces":[],"hostQualification":"unverified","dispatch":"blocked:malformed-input","hostExecution":"not-observed","persistence":"skipped:malformed-input","requestDigest":null,"continuation":{"status":"fresh"}}}'
MAX_HOOK_INPUT_BYTES=1048576

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd -P)"
RECOVERY="$REPO_ROOT/.trae/hooks/context-recovery.sh"

input_file=""
cleanup_input() {
  if [ -n "$input_file" ]; then
    rm -f -- "$input_file"
  fi
}
trap cleanup_input EXIT

if [ ! -t 0 ]; then
  if ! input_file=$(mktemp "${TMPDIR:-/tmp}/lazytrae-hook-input.XXXXXX"); then
    printf '%s\n' "$malformed_fallback"
    printf '%s\n' '[LazyTrae hook warning] Hook input could not be buffered safely.' >&2
    exit 0
  fi
  if ! head -c "$((MAX_HOOK_INPUT_BYTES + 1))" > "$input_file"; then
    printf '%s\n' "$malformed_fallback"
    printf '%s\n' '[LazyTrae hook warning] Hook input could not be read safely.' >&2
    exit 0
  fi
  input_size=$(LC_ALL=C wc -c < "$input_file")
  if [ "$input_size" -gt "$MAX_HOOK_INPUT_BYTES" ]; then
    printf '%s\n' "$malformed_fallback"
    printf '%s\n' '[LazyTrae hook warning] Hook input exceeds the safe size limit.' >&2
    exit 0
  fi
fi

read_hook_prompt() {
  node -e '
const fs = require("node:fs");
const [inputFile, mode] = process.argv.slice(1);
function readEvent() {
  if (!inputFile) return null;
  try {
    return JSON.parse(fs.readFileSync(inputFile, "utf8"));
  } catch (_) { return null; }
}
function promptFromEvent(event) {
  const prompt = event?.prompt || event?.user_prompt || "";
  return typeof prompt === "string" ? prompt : "";
}
function nativeAdvisory(directive) {
  if (directive.dispatch === "blocked:approval-required") {
    return "LazyTrae: Obtain explicit approval before taking the gated actions.";
  }
  if (directive.dispatch !== "presented-to-host") return "";
  const guidance = [];
  if (directive.workflowSurfaces.length) guidance.push("Use " + directive.workflowSurfaces.join(", then ") + ".");
  if (directive.explicitPlanOnly || directive.explicitWorkflow === "lazy-ulw-plan") {
    guidance.push("Stop before implementation.");
  }
  if (directive.verificationLevel) guidance.push("Use " + directive.verificationLevel + " verification.");
  return guidance.length ? "LazyTrae: " + guidance.join(" ") : "";
}
const event = readEvent();
if (mode === "validate") {
  try {
    const lines = fs.readFileSync(0, "utf8").split(/\r?\n/).filter(Boolean);
    const directive = JSON.parse(lines[0]).lazytraeAdaptive;
    if (lines.length !== 1 || directive?.kind !== "workflow-decision") process.exit(1);
    const native = event?.hook_event_name === "UserPromptSubmit";
    if (directive.dispatch === "blocked:malformed-input" && !native) {
      process.stdout.write("malformed");
    } else {
      const additionalContext = native ? nativeAdvisory(directive) : "";
      const output = native ? JSON.stringify(additionalContext ? {
        hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext },
      } : {}) : lines[0];
      process.stdout.write(output + "\n" + promptFromEvent(event));
    }
  } catch (_) {
    process.exit(1);
  }
} else {
  process.stdout.write(promptFromEvent(event));
}
' "$input_file" "$1"
}

prompt=""
if [ "${LAZYTRAE_ADAPTIVE_EMITTED:-0}" != "1" ]; then
  launcher=__LAZYTRAE_RELEASE_LAUNCHER__
  launcher=$(node -e '
const fs=require("fs"),path=require("path");
try {
  const candidate=process.argv[1];
  const stat=fs.lstatSync(candidate);
  const packageJson=JSON.parse(fs.readFileSync(path.join(path.dirname(candidate),"..","package.json"),"utf8"));
  const valid=path.isAbsolute(candidate)
    && path.basename(candidate)==="lazytrae.js"
    && path.basename(path.dirname(candidate))==="bin"
    && stat.isFile() && !stat.isSymbolicLink()
    && fs.realpathSync(candidate)===candidate
    && packageJson.name==="lazytrae-ai"
    && packageJson.version==="2.0.0";
  if(valid) process.stdout.write(candidate);
} catch (_) {}
' "$launcher" 2>/dev/null || true)
  if [ -n "$launcher" ]; then
    if [ -n "$input_file" ]; then
      if adaptive_output=$(LAZYTRAE_ADAPTIVE_ONLY=1 LAZYTRAE_CONVERSATION_SKIP=1 node "$launcher" --root "$REPO_ROOT" hook user-prompt-submit < "$input_file"); then :; else adaptive_output=""; fi
    else
      if adaptive_output=$(LAZYTRAE_ADAPTIVE_ONLY=1 LAZYTRAE_CONVERSATION_SKIP=1 node "$launcher" --root "$REPO_ROOT" hook user-prompt-submit "$@"); then :; else adaptive_output=""; fi
    fi
    if [ "$adaptive_output" = '{"lazytraeNoAdvisory":"conversation"}' ]; then
      exit 0
    fi
    if adaptive_result=$(printf '%s' "$adaptive_output" | read_hook_prompt validate); then
      if [ "$adaptive_result" = "malformed" ]; then
        printf '%s\n' "$adaptive_output"
        exit 0
      fi
      printf '%s\n' "${adaptive_result%%$'\n'*}"
      adaptive_suppress_legacy="1"
      if [[ "$adaptive_result" == *$'\n'* ]]; then
        prompt="${adaptive_result#*$'\n'}"
      fi
    else
      printf '%s\n' "$fallback"
      exit 0
    fi
  else
    printf '%s\n' "$fallback"
    exit 0
  fi
elif [ -n "$input_file" ]; then
  prompt=$(read_hook_prompt legacy 2>/dev/null || true)
fi

# Merge with possible command-line argument
if [ -z "$prompt" ] && [ $# -gt 0 ]; then
  prompt="$*"
fi

# ULTRAWORK trigger detection
if [ "$adaptive_suppress_legacy" != "1" ] && echo "$prompt" | grep -qiE '\b(ultrawork|ulw)\b' 2>/dev/null; then
  cat <<'ULTRAWORK_DIRECTIVE'
[LazyTrae] ⚡ ULTRAWORK MODE ENABLED!

You are now operating in ULTRAWORK mode. Follow this directive for the entire session:

## Tier Triage
Classify the work as LIGHT or HEAVY. HEAVY if any of these are true:
- Multi-file changes (>3 files)
- Cross-module refactoring
- Risk of breaking existing tests
- Requires research or design decisions
- User says "careful", "thorough", or similar

## Execution Loop: PIN → RED → GREEN → SURFACE → CLEAN

1. PIN: Anchor the goal. Write success criteria. Record starting state.
2. RED: Write the failing test or reproduce the bug. Prove it's broken.
3. GREEN: Make it pass. Smallest possible change. No refactoring.
4. SURFACE: Manual-QA proof. Real surface, not dry-run.
5. CLEAN: Refactor safely. Remove AI slop. Update docs.

## Verification
- HEAVY tier: binding reviewer gate — 5-agent parallel review
- All 5 evidence gates must pass: plan reread, automated, manual-QA, adversarial, cleanup
- No completion claim without evidence

## Stop Rules
Stop when all criteria pass + cleanup receipts + notepad current + reviewer approved.
If 2 consecutive failures, escalate. If 2 waves of exploration, stop and report.

To exit ultrawork mode, say "exit ultrawork" explicitly.
ULTRAWORK_DIRECTIVE
fi

# Keyword detection for LazyTrae commands
keywords="ulw-loop|start-work|ulw-plan|handoff|stop-continuation|ralph-loop|init-deep|review-work|remove-ai-slops"
if [ "$adaptive_suppress_legacy" != "1" ] && echo "$prompt" | grep -qiE "\\b($keywords)\\b" 2>/dev/null; then
  echo "[LazyTrae] LazyTrae workflow keyword detected. Ensure relevant skill is loaded."
fi

# Ulw-loop steering detection
if [ "$adaptive_suppress_legacy" != "1" ] && echo "$prompt" | grep -qiE '(LAZYTRAE_ULW_LOOP_STEER|lazytrae\.ulw-loop\.steer|lazytrae ulw-loop steer)' 2>/dev/null; then
  echo "[LazyTrae] Ulw-loop steering directive detected. Will be processed by loop engine."
fi

# Context-pressure detection
CONTEXT_MARKERS="context compacted|context_length_exceeded|skill descriptions were shortened|context_too_large|codex ran out of room|your input exceeds the context window|long threads and multiple compactions"
if echo "$prompt" | grep -qiE "($CONTEXT_MARKERS)" 2>/dev/null; then
  if [ -x "$RECOVERY" ]; then
    bash "$RECOVERY" mark "context-pressure marker in UserPromptSubmit" >/dev/null 2>&1 || true
  else
    echo "[LazyTrae] Context pressure detected. Recovery helper missing." >&2
  fi
fi

exit 0

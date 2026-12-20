#!/usr/bin/env bash
# LazyTrae v2.0.1 — PostToolUse hook
# Records changes and emits advisory context.
set -euo pipefail
emit_context() {
  [ -n "$1" ] || return 0
  printf '%s' "$1" | node -e '
let context="";
process.stdin.on("data",chunk=>context+=chunk);
process.stdin.on("end",()=>process.stdout.write(JSON.stringify({hookSpecificOutput:{hookEventName:"PostToolUse",additionalContext:context}})+"\n"));
' || true
}
REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SESSIONS="$REPO_ROOT/.lazytrae/state/sessions.json"
[ ! -t 0 ] || exit 0
source "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/bounded-input.bash"
hook_read_input || exit 0
[ -s "$HOOK_INPUT_FILE" ] || exit 0
# Read the command category, changed paths, and exit status from one parser.
if ! {
  IFS= read -r -d '' tool_kind &&
  IFS= read -r -d '' changed_files &&
  IFS= read -r -d '' exit_code
} < <(node -e '
const fs = require("node:fs");
try {
  const event = JSON.parse(fs.readFileSync(0, "utf8"));
  const input = event.tool_input || event.toolInput || {};
  const response = event.tool_response || event.toolResponse || {};
  const tool = event.tool_name || event.toolName || "";
  const changes = ["filePath", "file_path", "path", "target", "targetPath", "target_path"]
    .map(key => input[key]);
  if (Array.isArray(input.filePaths) || Array.isArray(input.file_paths)) {
    for (const entry of input.filePaths || input.file_paths || []) changes.push(entry);
  }
  const paths = changes.filter(value => typeof value === "string" && !value.includes("\0"));
  const status = response.exitCode || response.exit_code || response.status;
  let kind = "";
  if (/^(write|edit|multiedit|multi_edit|apply_patch|delete_files|deletefile)$/i.test(tool)) kind = "edit";
  if (/^(bash|shell_command|exec_command|RunCommand)$/i.test(tool)) kind = "command";
  const code = status == null ? "" : String(status).replaceAll("\0", "");
  process.stdout.write([kind, paths.join("\n"), code, ""].join("\0"));
} catch {}
' <"$HOOK_INPUT_FILE" 2>/dev/null); then
  exit 0
fi
if [ "$tool_kind" != edit ]; then
  if [ "$tool_kind" = command ] && [ -n "$exit_code" ] && [ "$exit_code" != 0 ]; then
    emit_context "[LazyTrae] Command exited unsuccessfully. Inspect the tool result before proceeding."
  fi
  exit 0
fi
# Record changed files in sessions.json
if [ -n "$changed_files" ] && [ -f "$SESSIONS" ]; then
  node -e "
try{
  const fs=require('fs');
  const path=require('path');
  const sessions=process.argv[1];
  const repoRoot=path.resolve(path.dirname(sessions),'..','..');
  const {runTransaction}=require(path.join(repoRoot,'.trae','hooks','runtime','state-transaction'));
  const paths=process.argv[2].split('\n').filter(Boolean);
  runTransaction(repoRoot,'sessions',()=>{
    const d=JSON.parse(fs.readFileSync(sessions,'utf-8'));
    const sid=d.current_session_id;
    if(sid&&d.sessions&&d.sessions[sid]){
      if(!d.sessions[sid].changed_files)d.sessions[sid].changed_files=[];
      for(const p of paths)if(!d.sessions[sid].changed_files.includes(p))d.sessions[sid].changed_files.push(p);
      d.sessions[sid].last_active_at=new Date().toISOString();
    }
    d.revision=(d.revision||0)+1;
    return {members:[{path:sessions,content:JSON.stringify(d,null,2)+'\n'}]};
  });
}catch(e){}" "$SESSIONS" "$changed_files" 2>/dev/null || true
fi
# Comment-checker: grep for AI-slop patterns in changed files
AI_SLOP_PATTERNS="// This function does|// This class represents|// This file contains|// TODO: implement|// TODO: remove|// removed code here|# This function does|# TODO: implement|# FIXME: implement|// FIXME: implement"
context=$(printf '%s\n' "$changed_files" | while IFS= read -r f; do
  [ -z "$f" ] && continue
  case "$f" in
    (/*) check_path="$f" ;;
    (*) check_path="$REPO_ROOT/$f" ;;
  esac
  if [ -f "$check_path" ]; then
    ext="${f##*.}"
    case "$ext" in
      (ts|js|py|rs|go|java|swift|kt|tsx|jsx|mjs|cjs)
        grep -q -i -E "$AI_SLOP_PATTERNS" "$check_path" 2>/dev/null && echo "[LazyTrae] AI-slop pattern detected in: $f" || true
        ;;
    esac
  fi
done)
# Include matching rule advice in the same host event.
rules_context=$(bash "$REPO_ROOT/.trae/hooks/dynamic-rules.sh" "$changed_files" 2>/dev/null || true)
if [ -n "$rules_context" ]; then
  context="${context}${context:+$'\n'}${rules_context}"
fi
emit_context "$context"
exit 0

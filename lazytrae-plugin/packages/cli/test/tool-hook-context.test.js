'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

let root;
test.before(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'lazytrae-tool-context-'));
  fs.mkdirSync(path.join(root, '.git'));
  const init = spawnSync(process.execPath, [path.resolve(__dirname, '../bin/lazytrae.js'), '--root', root, 'init', '--host', 'desktop'], { encoding: 'utf8' });
  assert.equal(init.status, 0, init.stderr || init.stdout);
  fs.writeFileSync(path.join(root, 'example.js'), '// TODO: implement SECRET_SOURCE_MARKER\n');
  fs.writeFileSync(path.join(root, '.trae/rules/javascript.md'), 'pattern: example\\.js$\nReview JavaScript changes.\n');
});
test.after(() => fs.rmSync(root, { recursive: true, force: true }));

function invoke(script, event) {
  return spawnSync('/bin/bash', [path.join(root, '.trae/hooks', script)], {
    cwd: root, input: JSON.stringify(event), encoding: 'utf8',
  });
}

const scenarios = [
  ['write advice', 'pre-tool-use.sh', 'PreToolUse', { tool_name: 'Write', tool_input: { file_path: 'example.js' } }, /read first/],
  ['destructive command advice', 'pre-tool-use.sh', 'PreToolUse', { tool_name: 'RunCommand', tool_input: { command: 'git push --force https://SECRET_COMMAND_MARKER@example.com/repo' } }, /Destructive git command/],
  ['command failure advice', 'post-tool-use.sh', 'PostToolUse', { tool_name: 'RunCommand', tool_response: { exit_code: 7 } }, /Command exited/],
  ['comment and rule advice', 'post-tool-use.sh', 'PostToolUse', { tool_name: 'Edit', tool_input: { file_path: 'example.js' } }, /Dynamic rules matched/],
];

for (const [name, script, hookEventName, event, expected] of scenarios) {
  test(`installed tool hook returns host-readable ${name} without blocking`, () => {
    // Given: an installed desktop hook and a host event that needs advisory context.
    // When: the actual shell entrypoint receives the event on stdin.
    const result = invoke(script, { ...event, hook_event_name: hookEventName, cwd: root });
    // Then: one JSON object carries all advice without permission or blocking decisions.
    assert.equal(result.status, 0, result.stderr);
    const output = JSON.parse(result.stdout);
    assert.deepEqual(Object.keys(output), ['hookSpecificOutput']);
    assert.deepEqual(Object.keys(output.hookSpecificOutput).sort(), ['additionalContext', 'hookEventName']);
    assert.equal(output.hookSpecificOutput.hookEventName, hookEventName);
    assert.match(output.hookSpecificOutput.additionalContext, expected);
    assert.doesNotMatch(result.stdout, /SECRET_COMMAND_MARKER|SECRET_SOURCE_MARKER/);
    if (name === 'comment and rule advice') assert.match(output.hookSpecificOutput.additionalContext, /AI-slop pattern detected/);
  });
}

for (const script of ['pre-tool-use.sh', 'post-tool-use.sh']) {
  test(`installed ${script} stays silent for an ordinary read`, () => {
    // Given: a supported read operation with no advisory conditions.
    // When: the installed hook processes it.
    const result = invoke(script, { tool_name: 'Read', tool_input: { file_path: 'example.js' } });
    // Then: it has no output and does not impede execution.
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '');
  });
}

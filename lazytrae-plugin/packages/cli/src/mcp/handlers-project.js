'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tool = {"name":"lazytrae.project","description":"Typed project tools over the local bound TRAE project. Start with action=project.context to discover exact project_id, revision, sources and plans. This read never initializes or edits. Use lazytrae.visualize for registered plan widgets; use action=command with a typed command containing the exact discovered project_id for other changes. Native delivery and approval stay unobserved until reported by TRAE.","inputSchema":{"type":"object","required":["action"],"additionalProperties":false,"properties":{"action":{"type":"string","enum":["read","command","project.context"]},"command":{"type":"object","description":"Use action=command. Send schema_version=1, exact project_id, command_id, expected_revision, operation and payload. Source edits require authority, source_id, expected_sha256, expected_source_revision and edits. One widget edit per call with explicit kind and widget; replacement uses unique widget.title. Prefer lazytrae.visualize for routine widget updates. Text edits can be batched. Preview changes nothing.","properties":{"schema_version":{"type":"integer","const":1},"project_id":{"type":"string","description":"Exact project_id returned by project.context."},"operation":{"type":"string"},"command_id":{"type":"string"},"expected_revision":{"type":"integer","minimum":0},"payload":{"type":"object","properties":{"authority":{"type":"string"},"source_id":{"type":"string"},"expected_sha256":{"type":"string"},"expected_source_revision":{"type":"integer","minimum":1},"edits":{"type":"array","items":{"type":"object","properties":{"kind":{"type":"string","enum":["set_task_state","set_task_text","rename_heading","move_section","set_plan_widget","insert_plan_widget"]},"anchor_id":{"type":"string"},"item":{"type":"integer","minimum":0},"state":{"enum":["checked","unchecked"]},"text":{"type":"string"},"widget":{"type":"object","properties":{"type":{"type":"string"},"title":{"type":"string"}},"required":["type","title"]},"title":{"type":"string"},"before_anchor_id":{"type":["string","null"]},"line":{"type":"integer","minimum":0}},"required":["kind"],"additionalProperties":false},"description":"Source edit operations. Exactly one edit per widget change; use visualize for routine widget edits. Other text edits may be batched."}}}}}}}};
const visualizeTool = {"name":"lazytrae.visualize","description":"Create or update one visualization in a registered plan. Discover exact project_id and source_id with lazytrae.project with action=project.context first. Submit a widget object and explicit authority; the tool checks accepted source digest and revisions automatically, rejects duplicate titles and source drift, and retains one saved receipt. No direct file writes.","inputSchema":{"type":"object","properties":{"project_id":{"type":"string"},"source_id":{"type":"string"},"widget":{"type":"object","description":"Stored Canvas widget. Use exact supported type and title. Metrics uses items (label,value,unit?,context?); trend uses unit,labels,series (label,values); decision uses choices,selected (zero-based integer),rationale. Other types follow VISUALIZATIONS.md. For HTML use only the restricted semantic HTML contract.","properties":{"type":{"type":"string","enum":["note","html","checklist","table","milestones","board","decision","workflow","evidence","metrics","trend"]},"title":{"type":"string"},"items":{"type":"array","items":{"type":"object","properties":{"label":{"type":"string"},"value":{"type":"number"},"unit":{"type":"string"},"context":{"type":"string"},"text":{"type":"string"},"checked":{"type":"boolean"},"date":{"type":"string"},"status":{"enum":["planned","in_progress","blocked","done"]},"owner":{"type":"string"},"artifact_id":{"type":"string"}},"additionalProperties":false}},"unit":{"type":"string"},"labels":{"type":"array","items":{"type":"string"}},"series":{"type":"array","items":{"type":"object","properties":{"label":{"type":"string"},"values":{"type":"array","items":{"type":"number"}}},"required":["label","values"],"additionalProperties":false}},"choices":{"type":"array","items":{"type":"object","properties":{"label":{"type":"string"},"tradeoff":{"type":"string"}},"required":["label"],"additionalProperties":false}},"selected":{"type":"integer","minimum":0},"rationale":{"type":"string"},"text":{"type":"string"},"html":{"type":"string"},"columns":{"type":"array","items":{"type":"string"}},"rows":{"type":"array","items":{"type":"array","items":{"type":"string"}}},"steps":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string"},"label":{"type":"string"},"task_id":{"type":"string"},"depends_on":{"type":"array","items":{"type":"string"}},"note":{"type":"string"}},"required":["id","label"],"additionalProperties":false}}},"required":["type","title"],"additionalProperties":false},"authority":{"type":"string"}},"required":["project_id","source_id","widget","authority"],"additionalProperties":false}};
function cliEntry() {
  const embedded = path.resolve(__dirname, '../index.js');
  const embeddedPackage = path.resolve(__dirname, '../../package.json');
  if (fs.existsSync(embeddedPackage) && JSON.parse(fs.readFileSync(embeddedPackage)).name === 'lazytrae-ai') return embedded;
  const manifest = require.resolve('lazytrae-ai/package.json');
  const info = JSON.parse(fs.readFileSync(manifest));
  const declared = require('../package.json').dependencies['lazytrae-ai'];
  const versionPinned = /^\d/.test(declared);
  if (info.name !== 'lazytrae-ai' || (versionPinned && info.version !== declared)) throw new Error('PROJECT_PACKAGE_MISMATCH');
  return path.join(path.dirname(manifest), 'src/index.js');
}
function handleProject(root, args) {
  if (!tool.inputSchema.properties.action.enum.includes(args.action) || Object.keys(args).some(key => !['action', 'command'].includes(key))) throw new Error('INVALID_PROJECT_ARGUMENTS');
  if (args.action === 'read' || args.action === 'project.context') {
    if (args.command !== undefined) throw new Error('INVALID_PROJECT_ARGUMENTS');
    const child = spawnSync(process.execPath, [cliEntry(), 'project', args.action === 'project.context' ? 'context' : 'read'], { cwd: root, encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    if (child.status !== 0) throw new Error('PROJECT_COMMAND_FAILED');
    return JSON.parse(child.stdout);
  }
  if (args.command === null || typeof args.command !== 'object' || Array.isArray(args.command)) throw new Error('INVALID_PROJECT_ARGUMENTS');
  const child = spawnSync(process.execPath, [cliEntry(), 'project', 'command', '--actor', 'mcp:lazytrae.project'], {
    cwd: root, encoding: 'utf8', input: JSON.stringify(args.command), timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
  if (child.status !== 0) throw new Error('PROJECT_COMMAND_FAILED');
  return JSON.parse(child.stdout);
}
function handleVisualize(root, args) {
  if (!args || typeof args !== 'object' || Array.isArray(args) || Object.keys(args).length !== 4 ||
      !['project_id', 'source_id', 'widget', 'authority'].every(key => Object.hasOwn(args, key)) ||
      typeof args.project_id !== 'string' || !args.project_id) throw new Error('INVALID_PROJECT_ARGUMENTS');
  const { project_id: projectId, ...request } = args;
  const child = spawnSync(process.execPath, [cliEntry(), 'project', 'visualize', '--actor', 'mcp:lazytrae.visualize', '--project-id', projectId], {
    cwd: root, encoding: 'utf8', input: JSON.stringify(request), timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
  if (child.status !== 0) {
    try { throw new Error(JSON.parse(child.stderr).code || 'PROJECT_COMMAND_FAILED'); }
    catch (error) { if (error instanceof SyntaxError) throw new Error('PROJECT_COMMAND_FAILED'); throw error; }
  }
  return JSON.parse(child.stdout);
}
module.exports = { tool, handleProject, visualizeTool, handleVisualize };

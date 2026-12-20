// LazyTrae MCP — Tool definitions and handler registry
// Re-exports from split modules for backward compatibility.

const { TOOLS } = require('./tool-defs');
const { tool: dashboardTool, handleDashboard } = require('./handlers-dashboard');
const { tool: projectTool, handleProject, visualizeTool, handleVisualize } = require('./handlers-project');
const { handleGetActivePlan, handleGetBoulderStatus, handleGetNextTask, handleGetParityStatus } = require('./handlers-read');
const { handleRecordEvidence, handleMarkTaskDone } = require('./handlers-evidence');
const { handleAddBlocker, handleRequestReview } = require('./handlers-review');
const { handleGenerateHandoff } = require('./handlers-handoff');
const {
  handleSymbolSearch,
  handleFindReferences,
  handleGotoDefinition,
  handleDiagnostics,
  handleDocsLookup,
  handleDependencyGraph,
} = require('./handlers-context');

const HANDLERS = {
  'lazytrae.dashboard': handleDashboard,
  'lazytrae.project': handleProject,
  'lazytrae.visualize': handleVisualize,
  'lazytrae.get_active_plan': handleGetActivePlan,
  'lazytrae.get_boulder_status': handleGetBoulderStatus,
  'lazytrae.get_next_task': handleGetNextTask,
  'lazytrae.record_evidence': handleRecordEvidence,
  'lazytrae.mark_task_done': handleMarkTaskDone,
  'lazytrae.add_blocker': handleAddBlocker,
  'lazytrae.request_review': handleRequestReview,
  'lazytrae.generate_handoff': handleGenerateHandoff,
  'lazytrae.get_parity_status': handleGetParityStatus,
  'lazytrae.symbol_search': handleSymbolSearch,
  'lazytrae.find_references': handleFindReferences,
  'lazytrae.goto_definition': handleGotoDefinition,
  'lazytrae.diagnostics': handleDiagnostics,
  'lazytrae.docs_lookup': handleDocsLookup,
  'lazytrae.dependency_graph': handleDependencyGraph,
};

module.exports = { TOOLS: [...TOOLS, dashboardTool, projectTool, visualizeTool], HANDLERS };

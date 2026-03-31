/**
 * buildDiagram.js
 *
 * Converts design JSON and built-in flows into Mermaid diagram strings.
 *
 * ─── HOW FLOWCHARTS DIFFER FROM ARCHITECTURE DIAGRAMS ────────────────────────
 *
 * Architecture diagram  (graph TD)
 *   Models the STATIC STRUCTURE of the system — what components exist and how
 *   they are connected. Every node is a service/component, every arrow is a
 *   dependency or data-flow link. There are no branches, no decisions, no
 *   loops. The diagram answers: "What are the parts and how do they talk?"
 *
 *   Syntax clues:  graph TD, A --> B, rectangular nodes only.
 *
 * Workflow / Flowchart  (flowchart TD)
 *   Models the DYNAMIC BEHAVIOUR of the system — the sequence of steps a
 *   request or user action takes through time. Crucially, it supports:
 *     • Decision nodes  {"question?"}   — diamond shapes, represent IF branches
 *     • Labelled edges  A -->|Yes| B    — different outcomes of a decision
 *     • Start/end nodes ([label])       — stadium shape, marks entry/exit points
 *     • Loops           B --> A         — back-edges for retry paths
 *   The diagram answers: "What happens, step by step, and what can go wrong?"
 *
 *   Syntax clues:  flowchart TD, labelled arrows, mixed node shapes.
 *
 * ─── MERMAID NODE SHAPES ─────────────────────────────────────────────────────
 *
 *   NodeId["Label"]     → rectangle      — process / service
 *   NodeId{"Label?"}    → diamond        — decision (branching point)
 *   NodeId([Label])     → stadium/pill   — start or end terminal
 *   NodeId(Label)       → rounded rect   — sub-process
 *
 * ─── EXPORTED FUNCTIONS ──────────────────────────────────────────────────────
 *
 *   servicesToDiagram(services)       Architecture: services array → graph TD
 *   workflowToDiagram(workflow)       Workflow: AI steps array → flowchart TD
 *                                     Detects decision nodes automatically.
 *   loginFlowDiagram()                Hardcoded login flow with branches/loops
 *   systemDesignFlowDiagram()         Hardcoded design generation flow
 *   buildDiagram(design)              Architecture orchestrator (used by DesignPage)
 *   buildWorkflowDiagram(design)      Workflow orchestrator (used by DesignPage)
 */

// ── Internal helpers ──────────────────────────────────────────────────────────

/**
 * toNodeId — strips everything except letters and digits.
 * "API Gateway" → "APIGateway"   "Auth Service" → "AuthService"
 */
function toNodeId(name) {
  return String(name).replace(/[^a-zA-Z0-9]/g, '') || 'Node';
}

/**
 * sanitise — makes text safe inside Mermaid ["label"] syntax.
 * Replaces double-quotes (would close the label) and collapses newlines.
 */
function sanitise(text) {
  return String(text).replace(/"/g, "'").replace(/\n/g, ' ').trim();
}

/**
 * isDecisionStep — heuristic that detects whether an AI-generated workflow
 * step should be rendered as a diamond decision node rather than a rectangle.
 *
 * Looks for verbs and patterns that imply an IF branch:
 *   "Check credentials", "Validate token", "Is authenticated?",
 *   "Verify access", "Has permission", "Authenticate user"
 */
const DECISION_KEYWORDS = /\b(check|validate|verify|is |are |has |have |authenticate|authorize|valid|invalid|success|fail|exist)\b/i;

function isDecisionStep(step) {
  const text = `${step.name} ${step.description || ''}`;
  return DECISION_KEYWORDS.test(text) || text.trim().endsWith('?');
}

// ── Architecture diagram ──────────────────────────────────────────────────────

/**
 * servicesToDiagram(services)
 *
 * Converts a flat list of service names into a top-down Mermaid graph
 * where each service points to the next one in the list.
 *
 *   Input:   ["Frontend", "API Gateway", "Auth Service", "Database"]
 *   Output:  graph TD
 *                Frontend --> APIGateway
 *                APIGateway["API Gateway"]
 *                ...
 *
 * Node definitions are only emitted when the display name differs from the
 * sanitised ID (i.e. the name contained spaces or punctuation).
 */
export function servicesToDiagram(services) {
  if (!Array.isArray(services) || services.length === 0) {
    return 'graph TD\n    App["Application"]';
  }

  const lines = ['graph TD'];

  services.forEach(service => {
    const id    = toNodeId(service);
    const label = sanitise(service);
    if (id !== label) {
      lines.push(`    ${id}["${label}"]`);
    }
  });

  for (let i = 0; i < services.length - 1; i++) {
    const from = toNodeId(services[i]);
    const to   = toNodeId(services[i + 1]);
    lines.push(`    ${from} --> ${to}`);
  }

  return lines.join('\n');
}

// ── Workflow / flowchart diagrams ─────────────────────────────────────────────

/**
 * workflowToDiagram(workflow)
 *
 * Converts an AI-generated workflow array into a Mermaid flowchart.
 *
 * Improvements over the basic version:
 *   • Detects decision steps via keyword heuristic → diamond shape
 *   • Decision nodes get Yes/No branches to the next step (Yes) and back
 *     to a "show error" node (No), making the diagram non-linear
 *   • Regular steps use rectangles
 *   • First step gets a stadium start node
 *
 *   Input:
 *     [
 *       { step: 1, name: "User submits form",    description: "..." },
 *       { step: 2, name: "Validate input",        description: "..." },
 *       { step: 3, name: "Save to database",      description: "..." },
 *     ]
 *
 *   Output:
 *     flowchart TD
 *         W0(["User submits form"])
 *         W1{"Validate input?"}
 *         W2["Save to database"]
 *         Err["Error / retry"]
 *         W0 --> W1
 *         W1 -->|Yes| W2
 *         W1 -->|No| Err
 *         Err --> W0
 */
export function workflowToDiagram(workflow) {
  if (!Array.isArray(workflow) || workflow.length === 0) {
    return 'flowchart TD\n    A(["Start"])';
  }

  const lines = ['flowchart TD'];

  // ── Node definitions ────────────────────────────────────────────────────────
  workflow.forEach((step, i) => {
    const label = sanitise(step.name);
    if (i === 0) {
      // First step: stadium shape — marks the entry point
      lines.push(`    W${i}(["${label}"])`);
    } else if (isDecisionStep(step)) {
      // Decision: diamond shape, question mark appended if not already there
      const q = label.endsWith('?') ? label : `${label}?`;
      lines.push(`    W${i}{"${q}"}`);
    } else {
      // Regular process step: rectangle
      lines.push(`    W${i}["${label}"]`);
    }
  });

  // Error/retry node — target of "No" branches from decision nodes
  const hasDecisions = workflow.some(isDecisionStep);
  if (hasDecisions) {
    lines.push('    WErr["Error / retry"]');
  }

  // ── Edges ───────────────────────────────────────────────────────────────────
  for (let i = 0; i < workflow.length - 1; i++) {
    if (isDecisionStep(workflow[i])) {
      // Decision → Yes path continues forward, No path goes to error node
      lines.push(`    W${i} -->|Yes| W${i + 1}`);
      lines.push(`    W${i} -->|No| WErr`);
    } else {
      lines.push(`    W${i} --> W${i + 1}`);
    }
  }

  // Error node loops back to step 0 (retry)
  if (hasDecisions) {
    lines.push('    WErr --> W0');
  }

  return lines.join('\n');
}

/**
 * loginFlowDiagram()
 *
 * Hardcoded flowchart for the authentication flow.
 * Demonstrates all node shapes and labelled branch edges.
 *
 * Flow:
 *   User opens app
 *     → Login page
 *       → Enter credentials
 *         → Check credentials?
 *           → Yes → Dashboard → [end]
 *           → No  → Show error
 *                    → Retry?
 *                      → Yes → Enter credentials  (loop back)
 *                      → No  → User opens app     (restart)
 */
export function loginFlowDiagram() {
  return `flowchart TD
    Start(["User opens app"])
    LoginPage["Login Page"]
    EnterCreds["Enter email & password"]
    CheckCreds{"Valid credentials?"}
    Dashboard["Dashboard"]
    Done(["Session started"])
    ShowError["Show error message"]
    Retry{"Retry?"}

    Start      --> LoginPage
    LoginPage  --> EnterCreds
    EnterCreds --> CheckCreds
    CheckCreds -->|Yes| Dashboard
    CheckCreds -->|No|  ShowError
    Dashboard  --> Done
    ShowError  --> Retry
    Retry      -->|Yes| EnterCreds
    Retry      -->|No|  Start`;
}

/**
 * systemDesignFlowDiagram()
 *
 * Hardcoded flowchart for the system design generation flow.
 *
 * Flow:
 *   User on dashboard
 *     → Enter app idea
 *       → Call AI API
 *         → API success?
 *           → Yes → Display design → Auto-save
 *                     → Save success? → Yes → View in history
 *                                     → No  → Show save warning (non-fatal)
 *           → No  → Show error toast → Retry? → Yes → Call AI API
 *                                              → No  → Dashboard
 */
export function systemDesignFlowDiagram() {
  return `flowchart TD
    Dashboard(["Dashboard"])
    EnterIdea["Enter app idea"]
    CallAI["Call AI generation API"]
    APISuccess{"API call success?"}
    DisplayDesign["Display design results"]
    AutoSave["Auto-save design"]
    SaveSuccess{"Save success?"}
    ViewHistory["View in history"]
    SaveWarn["Show save warning"]
    ErrorToast["Show error toast"]
    RetryAPI{"Retry generation?"}

    Dashboard     --> EnterIdea
    EnterIdea     --> CallAI
    CallAI        --> APISuccess
    APISuccess    -->|Yes| DisplayDesign
    APISuccess    -->|No|  ErrorToast
    DisplayDesign --> AutoSave
    AutoSave      --> SaveSuccess
    SaveSuccess   -->|Yes| ViewHistory
    SaveSuccess   -->|No|  SaveWarn
    SaveWarn      --> ViewHistory
    ErrorToast    --> RetryAPI
    RetryAPI      -->|Yes| CallAI
    RetryAPI      -->|No|  Dashboard`;
}

// ── Orchestrators ─────────────────────────────────────────────────────────────

/**
 * buildDiagram(design)
 *
 * Returns the ARCHITECTURE diagram string for the given design object.
 * Used by the Architecture tab in DesignPage.
 */
export function buildDiagram(design) {
  if (design?.services?.length > 0) return servicesToDiagram(design.services);
  if (design?.workflow?.length  > 0) return workflowToDiagram(design.workflow);
  return 'graph TD\n    A["Architecture diagram"]';
}

/**
 * buildWorkflowDiagram(design, index)
 *
 * Returns the Mermaid diagram string for a specific workflow by index.
 *
 * New format (design.workflows): AI-generated array of { name, description, diagram }.
 *   The diagram string is already valid Mermaid — return it directly.
 *
 * Legacy format (design.workflow): Array of { step, name, description } objects.
 *   Convert via workflowToDiagram() for backwards compatibility with old saves.
 *
 * Falls back to systemDesignFlowDiagram() if nothing is available.
 *
 * @param {object}  design  Full design object from the API
 * @param {number}  index   Which workflow to return (default 0)
 */
export function buildWorkflowDiagram(design, index = 0) {
  // New format — AI generated Mermaid directly
  if (Array.isArray(design?.workflows) && design.workflows.length > 0) {
    const wf = design.workflows[index] ?? design.workflows[0];
    return wf?.diagram || systemDesignFlowDiagram();
  }
  // Legacy format — convert step objects to Mermaid
  if (Array.isArray(design?.workflow) && design.workflow.length > 0) {
    return workflowToDiagram(design.workflow);
  }
  return systemDesignFlowDiagram();
}

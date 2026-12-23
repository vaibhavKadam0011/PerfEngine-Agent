# PerfEngine-Agent — System Architecture

> Autonomous AI Performance Engineer for React Applications

## High-Level Overview

PerfEngine-Agent is a **100% local JavaScript/Node.js** agentic system that autonomously profiles, analyzes, and optimizes React applications. It uses a **LangGraph-based state machine** to orchestrate a multi-step pipeline, a **Groq-hosted LLM** for intelligent code generation, and a **React dashboard** for real-time monitoring and Human-in-the-Loop (HITL) intervention.

```mermaid
graph TB
    subgraph "Frontend [:5173]"
        Dashboard["React Dashboard"]
        WS_Client["WebSocket Client"]
        REST_Client["REST API Client"]
    end

    subgraph "Backend [:3000]"
        Express["Express Server"]
        WS_Server["WebSocket Server"]
        AuditService["Audit Service"]
        LangGraphRunner["LangGraph Runner"]
        ToolRegistry["Tool Registry"]
        LLM_Client["LLM Client (Groq)"]
        KnowledgeService["Knowledge Service (RAG)"]
    end

    subgraph "LangGraph State Machine"
        Profile --> Analyze
        Analyze --> Optimize
        Optimize -->|Low Risk| ApplyPatch
        Optimize -->|Medium/High Risk| WaitForApproval
        Optimize -->|Failed| Reflect
        WaitForApproval -->|Approved| ApplyPatch
        WaitForApproval -->|Rejected| Reflect
        ApplyPatch --> Test
        Test --> Benchmark
        Benchmark --> Evaluate
        Evaluate -->|KEEP| END_SUCCESS["✅ END"]
        Evaluate -->|REVERT| Revert
        Revert --> Reflect
        Reflect -->|Max Attempts| END_FAILED["❌ END"]
        Reflect -->|Retry| Replan
        Replan --> Optimize
    end

    subgraph "External"
        TargetApp["Target React App [:5174]"]
        GroqAPI["Groq Cloud API"]
    end

    Dashboard -->|REST| Express
    Dashboard -->|WebSocket| WS_Server
    LangGraphRunner -->|Orchestrates| ToolRegistry
    ToolRegistry -->|Generates code| LLM_Client
    LLM_Client -->|API calls| GroqAPI
    ToolRegistry -->|Profiles| TargetApp
    ToolRegistry -->|Patches| TargetApp
    AuditService -->|Broadcasts events| WS_Server
    WS_Server -->|STATE_SYNC / Events| WS_Client
```

---

## Project Structure

```
PerfEngine-Agent/
├── frontend/                    # React Dashboard (Vite, :5173)
│   └── src/
│       ├── App.jsx              # Root component
│       ├── main.jsx             # Entry point
│       ├── index.css            # Global styles
│       ├── pages/
│       │   └── Dashboard.jsx    # Main dashboard (useReducer state machine)
│       ├── components/
│       │   ├── AgentTimeline.jsx     # Step-by-step execution timeline
│       │   ├── MetricsPanel.jsx      # Baseline vs Current metrics table
│       │   ├── PerformanceChart.jsx  # Recharts bar chart visualization
│       │   ├── CodeDiff.jsx          # Shows applied patch content
│       │   ├── AuditControls.jsx     # Start/Cancel audit controls
│       │   └── ApprovalPanel.jsx     # HITL approve/reject UI
│       ├── hooks/
│       │   └── useWebSocket.js  # WebSocket connection manager
│       └── services/
│           └── api.js           # REST API client (createAudit, submitApproval, etc.)
│
├── backend/                     # Node.js Backend (Express, :3000)
│   ├── .env                     # GROQ_API_KEY, GROQ_MODEL config
│   └── src/
│       ├── index.js             # Express + HTTP server bootstrap
│       ├── server/
│       │   └── websocket.js     # WebSocket server (subscriptions, broadcast, STATE_SYNC)
│       ├── agent/
│       │   ├── State.js         # AgentState class (initial state template)
│       │   ├── LangGraphRunner.js   # Main orchestrator (stream-based graph execution)
│       │   ├── Evaluator.js     # Decision engine (KEEP vs REVERT)
│       │   ├── Planner.js       # LLM-based planning
│       │   ├── Reflection.js    # Failed attempt analysis
│       │   └── graph/
│       │       ├── graphState.js # LangGraph Annotation schema (26 fields)
│       │       ├── graph.js      # StateGraph definition (nodes + edges)
│       │       ├── nodes.js      # Node implementations (10 nodes)
│       │       └── edges.js      # Conditional routing functions (4 routers)
│       ├── llm/
│       │   ├── ollama.js        # LLM abstraction (Groq primary, Ollama fallback)
│       │   └── prompts.js       # System prompt + optimization prompt builder
│       ├── services/
│       │   ├── auditService.js      # Audit lifecycle (CRUD, start, cancel, approve)
│       │   ├── optimizationService.js # LLM-powered optimization candidate generation
│       │   ├── patchService.js      # Safe file patching (backup, validate syntax, write)
│       │   ├── benchmarkService.js  # Metrics comparison engine
│       │   ├── approvalService.js   # Risk evaluation & approval policy
│       │   └── knowledgeService.js  # RAG: TF-IDF search over knowledge base
│       └── tools/
│           ├── toolRegistry.js      # Central tool registry
│           ├── profilerTools.js     # Profile target app (simulated metrics)
│           ├── astTools.js          # AST analysis (find optimization candidates)
│           ├── optimizeTools.js     # LLM + RAG → optimization candidates
│           ├── patchTools.js        # Apply/revert code patches
│           ├── testTools.js         # Run npm build/test
│           ├── benchmarkTools.js    # Post-patch performance measurement
│           ├── evaluateTools.js     # KEEP/REVERT decision
│           ├── reflectionTools.js   # Log failed attempts
│           ├── replanTools.js       # Reset state for retry
│           ├── fileTools.js         # Safe file read/write
│           └── gitTools.js          # Git diff generation
│
├── target-app/                  # React app being optimized (Vite, :5174)
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       └── components/
│           ├── Chart.jsx        # Primary optimization target
│           ├── DataTable.jsx
│           └── Dashboard.jsx
│
├── knowledge/                   # RAG Knowledge Base (Markdown files)
│   ├── react-performance/       # React.memo, useMemo, useCallback patterns
│   ├── optimization-patterns/   # Code splitting, lazy loading, virtualization
│   ├── javascript-performance/  # Bundle analysis, tree shaking
│   ├── web-vitals/              # LCP, CLS, FID best practices
│   └── anti-patterns/           # Common React anti-patterns
│
├── analyzer/                    # Standalone AST analyzer module
│   └── tests/
│       └── analyzer.test.js
│
├── sandbox/                     # Runtime data
│   ├── audits/                  # JSON snapshots of every audit run
│   └── backups/                 # File backups before patching
│
├── profiler/                    # Standalone profiler module
├── scripts/                     # Utility scripts
└── docs/                        # Documentation
```

---

## Core Components in Detail

### 1. LangGraph State Machine

The heart of the system. Defined in [`graph.js`](../../backend/src/agent/graph/graph.js).

```mermaid
stateDiagram-v2
    [*] --> profile
    profile --> analyze
    analyze --> optimize
    
    optimize --> wait_for_approval: MEDIUM/HIGH risk
    optimize --> apply_patch: LOW risk
    optimize --> reflect: Optimization failed
    
    wait_for_approval --> apply_patch: APPROVED
    wait_for_approval --> reflect: REJECTED
    wait_for_approval --> wait_for_approval: Still pending (NodeInterrupt)
    
    apply_patch --> test
    test --> benchmark
    benchmark --> evaluate
    
    evaluate --> [*]: KEEP → SUCCESS
    evaluate --> revert: REVERT
    
    revert --> reflect
    
    reflect --> [*]: Max attempts reached → FAILED
    reflect --> replan: Retry available
    
    replan --> optimize
```

**10 Graph Nodes** (defined in [`nodes.js`](../../backend/src/agent/graph/nodes.js)):

| Node | Purpose | Tool Used |
|------|---------|-----------|
| `profile` | Measure baseline performance of target app | `profile_app` |
| `analyze` | AST analysis to find optimization candidates | `analyze_ast` |
| `optimize` | LLM generates optimization strategy + RAG enrichment | `optimize` |
| `wait_for_approval` | Pause for human approval (NodeInterrupt) | — |
| `apply_patch` | LLM generates patched code → writes to file | `patch_code` |
| `test` | Run `npm run build` to validate patch | `run_tests` |
| `benchmark` | Re-measure performance after patch | `benchmark` |
| `evaluate` | Compare baseline vs current, decide KEEP/REVERT | `Evaluator` |
| `revert` | Restore original file from backup | `revert_patch` |
| `reflect` | Log failed attempt with fingerprint | `reflect` |
| `replan` | Reset state for next optimization attempt | `replan` |

**4 Conditional Routers** (defined in [`edges.js`](../../backend/src/agent/graph/edges.js)):

| Router | After Node | Routes To |
|--------|-----------|-----------|
| `routeAfterOptimize` | optimize | `WAIT_FOR_APPROVAL` / `PATCH` / `REFLECT` |
| `routeAfterApproval` | wait_for_approval | `PATCH` / `REFLECT` / `WAIT_FOR_APPROVAL` |
| `routeAfterEvaluate` | evaluate | `FINISH` (END) / `REVERT` |
| `routeAfterReflect` | reflect | `FINISH_FAILED` (END) / `REPLAN` |

---

### 2. LangGraph Runner

[`LangGraphRunner.js`](../../backend/src/agent/LangGraphRunner.js) — The orchestrator that drives the graph.

**Key behaviors:**
- Uses `MemorySaver` checkpointer for graph state persistence
- Streams graph execution chunk-by-chunk
- Handles `NodeInterrupt` for HITL approval pause/resume
- Maintains `executionHistory[]` for timeline tracking
- Emits events: `AGENT_STARTED`, `STEP_COMPLETE`, `TOOL_COMPLETED`, `APPROVAL_REQUIRED`, `AGENT_FINISHED`, `AGENT_ERROR`
- Max 30 iterations (recursion limit)
- Max 3 optimization attempts before giving up

---

### 3. LLM Integration

[`ollama.js`](../../backend/src/llm/ollama.js) — Dual LLM backend with Groq primary.

```
┌─────────────────────────────┐
│  generate(prompt, options)  │
├─────────────────────────────┤
│  if GROQ_API_KEY exists:    │
│    → Groq Cloud API         │
│    → Model: qwen/qwen3.8-27b│
│    → Retry: 3x with 15s/30s/45s backoff │
│    → Supports JSON mode     │
│  else:                      │
│    → Local Ollama            │
│    → Model: qwen2.5-coder   │
└─────────────────────────────┘
```

**LLM is called in two places:**
1. **Optimize step** ([`optimizationService.js`](../../backend/src/services/optimizationService.js)): Generates structured JSON optimization candidate
2. **Patch step** ([`nodes.js:patchNode`](../../backend/src/agent/graph/nodes.js#L37-L97)): Generates actual modified source code

---

### 4. RAG Knowledge Service

[`knowledgeService.js`](../../backend/src/services/knowledgeService.js) — Local TF-IDF search over markdown knowledge base.

```
knowledge/
├── react-performance/       → useMemo, React.memo, useCallback
├── optimization-patterns/   → Code splitting, lazy loading
├── javascript-performance/  → Bundle analysis, tree shaking
├── web-vitals/              → LCP, CLS, FID
└── anti-patterns/           → Inline functions, prop drilling
```

The `optimize` tool queries this knowledge base with the search term `"react performance memoization calculation rendering"` and injects the top 3 matching patterns into the LLM prompt as `retrievedKnowledge`.

---

### 5. Tool Registry

[`toolRegistry.js`](../../backend/src/tools/toolRegistry.js) — Central registry with permission system.

| Tool | Permission | Description |
|------|-----------|-------------|
| `profile_app` | `read` | Simulated performance profiling of target app |
| `analyze_ast` | `read` | Finds expensive-render-calculation candidates |
| `optimize` | `generate` | LLM + RAG → structured optimization candidate |
| `patch_code` | `write` | Reads source → LLM generates patch → validates syntax → writes file |
| `run_tests` | `execute` | Runs `npm run build` in target app sandbox |
| `benchmark` | `read` | Post-patch performance measurement |
| `reflect` | `read` | Logs failed attempt with strategy fingerprint |
| `replan` | `read` | Resets patch/test/benchmark state for retry |
| `revert_patch` | `write` | Restores file from backup |

---

### 6. Safety & Sandboxing

[`patchService.js`](../../backend/src/services/patchService.js) enforces:

- **Path traversal prevention**: All paths resolved and verified within `projectPath`
- **Forbidden paths**: `.env`, `.git`, `node_modules` are blocked
- **Allowed extensions**: Only `.js`, `.jsx`, `.css` can be patched
- **Syntax validation**: Uses `@babel/parser` to validate generated code before writing
- **Automatic backups**: Every file is backed up before patching to `sandbox/backups/`
- **Atomic revert**: If write fails, backup is immediately restored

---

### 7. Evaluation Engine

[`Evaluator.js`](../../backend/src/agent/Evaluator.js) makes the KEEP/REVERT decision:

```
Decision Matrix:
┌──────────────────┬────────────────┬──────────┐
│ Condition        │ Outcome        │ Decision │
├──────────────────┼────────────────┼──────────┤
│ Tests failed     │ Build broken   │ REVERT   │
│ Perf degraded    │ Regression     │ REVERT   │
│ Perf < 5% gain   │ Below threshold│ REVERT   │
│ Perf ≥ 5% gain   │ Improved       │ KEEP ✅  │
└──────────────────┴────────────────┴──────────┘
```

---

### 8. HITL Approval Flow

[`approvalService.js`](../../backend/src/services/approvalService.js) + `NodeInterrupt`:

```
Risk Assessment Policy:
  - Dependencies changed (package.json, vite.config) → HIGH
  - > 2 files changed → MEDIUM
  - 1-2 files, no deps → LOW

Approval Policy:
  - LOW risk → Auto-approved (skip approval)
  - MEDIUM/HIGH risk → NodeInterrupt → Dashboard shows ApprovalPanel
  - User clicks Approve/Reject → Resume graph
```

---

### 9. Frontend Dashboard

[`Dashboard.jsx`](../../frontend/src/pages/Dashboard.jsx) — React `useReducer` state machine.

**Components:**

| Component | Purpose |
|-----------|---------|
| `AuditControls` | Project path input, Start/Cancel buttons, status display |
| `AgentTimeline` | Real-time step timeline (PROFILE → ANALYZE → OPTIMIZE → ...) |
| `MetricsPanel` | Baseline vs Current metrics comparison table |
| `PerformanceChart` | Recharts bar chart (Load, LCP, JS) |
| `ApprovalPanel` | Shows optimization candidate details + Approve/Reject buttons |
| `CodeDiff` | Displays applied patch content |

**State synchronization:**
```
1. User clicks "Start Audit"
   → POST /api/audits → REST creates audit
   → WebSocket SUBSCRIBE → Initial STATE_SYNC

2. Agent runs in background
   → Each node emits events → broadcast to subscribed clients
   → Frontend reducer processes TOOL_COMPLETED, APPROVAL_REQUIRED, etc.

3. Agent finishes
   → Final STATE_SYNC broadcast → Frontend gets complete metrics
```

---

### 10. Communication Architecture

```mermaid
sequenceDiagram
    participant User
    participant Dashboard
    participant Express
    participant AuditService
    participant LangGraphRunner
    participant Groq
    participant TargetApp

    User->>Dashboard: Click "Start Audit"
    Dashboard->>Express: POST /api/audits
    Express->>AuditService: createAudit()
    AuditService-->>Express: { taskId }
    Express-->>Dashboard: { taskId }
    
    Dashboard->>Express: WS: SUBSCRIBE(taskId)
    Express-->>Dashboard: WS: STATE_SYNC (initial)
    
    AuditService->>LangGraphRunner: run(goal, projectPath)
    
    LangGraphRunner->>TargetApp: profile_app
    LangGraphRunner-->>Dashboard: WS: TOOL_COMPLETED(profile)
    
    LangGraphRunner->>LangGraphRunner: analyze_ast
    LangGraphRunner-->>Dashboard: WS: TOOL_COMPLETED(analyze)
    
    LangGraphRunner->>Groq: Generate optimization (JSON)
    Groq-->>LangGraphRunner: Candidate
    LangGraphRunner-->>Dashboard: WS: TOOL_COMPLETED(optimize)
    
    alt Low Risk
        LangGraphRunner->>Groq: Generate patched code
        Groq-->>LangGraphRunner: New source code
        LangGraphRunner->>TargetApp: Write patched file
        LangGraphRunner-->>Dashboard: WS: TOOL_COMPLETED(apply_patch)
    else Medium/High Risk
        LangGraphRunner-->>Dashboard: WS: APPROVAL_REQUIRED
        User->>Dashboard: Click Approve
        Dashboard->>Express: POST /api/audits/:id/approval
        Express->>LangGraphRunner: resume()
    end
    
    LangGraphRunner->>TargetApp: npm run build
    LangGraphRunner->>TargetApp: benchmark
    LangGraphRunner->>LangGraphRunner: evaluate (KEEP/REVERT)
    
    LangGraphRunner-->>Dashboard: WS: AGENT_FINISHED
    LangGraphRunner-->>Dashboard: WS: STATE_SYNC (final)
```

---

## Configuration

### Environment Variables (`backend/.env` (create locally; never commit))

| Variable | Description | Current Value |
|----------|-------------|---------------|
| `GROQ_API_KEY` | Groq Cloud API key | `YOUR_GROQ_API_KEY` |
| `GROQ_MODEL` | Active LLM model | `qwen/qwen3.8-27b` |
| `OLLAMA_BASE_URL` | Fallback Ollama URL | `http://localhost:11434` |
| `OLLAMA_MODEL` | Fallback Ollama model | `qwen2.5-coder` |

### Ports

| Service | Port | Purpose |
|---------|------|---------|
| Backend (Express + WS) | `:3000` | REST API + WebSocket |
| Frontend (Vite) | `:5173` | React Dashboard |
| Target App (Vite) | `:5174` | React app being optimized |
| Ollama (optional) | `:11434` | Local LLM fallback |

---

## Data Flow Summary

```
User Request → REST API → AuditService → LangGraphRunner
                                              │
                    ┌─────────────────────────┤
                    ▼                         ▼
              Tool Registry           LLM (Groq/Ollama)
                    │                         │
         ┌─────────┼─────────┐               │
         ▼         ▼         ▼               ▼
    Profiler   AST Analyzer  Patcher ←── Code Generation
         │         │         │
         ▼         ▼         ▼
    Metrics    Findings   Patched File
         │         │         │
         └────┬────┘         │
              ▼              ▼
         Knowledge      Test Runner
         Service (RAG)       │
              │              ▼
              └──────► Evaluator → KEEP/REVERT
                              │
                              ▼
                    WebSocket Broadcast → Dashboard UI
```

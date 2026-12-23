# Real-Time Architecture

The PerfEngine-Agent uses a hybrid communication model, utilizing both REST for commands and WebSockets for real-time streaming.

## Flow

1. **REST Initiation**: 
   The React dashboard sends a `POST /api/audits` request with the `projectPath`. The Backend returns a `taskId` immediately.

2. **Agent Execution**:
   The `startAudit` service spins up the `Agent` class asynchronously. The agent loop begins running.

3. **Event Broadcasting**:
   The `Agent` extends `EventEmitter`. As it makes decisions and executes tools, it emits events (e.g. `TOOL_STARTED`, `TOOL_COMPLETED`).
   The `AuditService` catches these events and forwards them to the WebSocket Broadcaster.

4. **WebSocket Streaming**:
   The dashboard subscribes to the `taskId` via WebSocket (`ws://localhost:3000/ws`). The Broadcaster streams the sanitized agent events to the client.

5. **State Reduction**:
   The React dashboard uses `useReducer` to digest the incoming event stream. For example, `PATCH_CREATED` populates the CodeDiff component, and `BENCHMARK_COMPLETED` populates the PerformanceChart.

## Safety
The API strips out chain-of-thought and internal LLM reasoning, ensuring only structured, objective data (like AST findings and performance metrics) reaches the client.

# Architecture Decisions

## Why Node.js?
**Problem**: The project needed a unified, simple environment.
**Decision**: 100% JavaScript (Node.js/React).
**Reason**: This eliminates the overhead of managing Python environments (pip, venv) alongside JS tooling. It allows seamless sharing of AST analysis logic and frontend instrumentation.
**Tradeoff**: We cannot use Python's mature AI ecosystem (LangChain Python, LlamaIndex), requiring us to implement agent primitives or use newer JS variants like LangGraph.js.

## Why Ollama?
**Problem**: Cloud LLMs pose privacy risks for proprietary codebases.
**Decision**: Use Ollama for local inference.
**Reason**: Keeps all source code entirely on the host machine.
**Tradeoff**: Slower inference speeds and constrained to smaller models (like 7B/14B parameters) based on the user's hardware.

## Why Qwen2.5-Coder?
**Problem**: We need an LLM highly capable of coding and refactoring.
**Decision**: Qwen2.5-Coder.
**Reason**: Specifically trained for programming tasks, offering exceptional performance on AST manipulation and React context within a small local footprint.
**Tradeoff**: May lack some general-purpose reasoning compared to Llama 3.2, but makes up for it in syntax adherence.

## Why Custom Agent Loop vs LangGraph?
**Problem**: How to orchestrate the "Goal -> Analyze -> Act -> Evaluate" loop.
**Decision**: Implemented a Custom Agent loop initially, then integrated LangGraph.js.
**Reason**: Building the custom loop first demonstrated a deep understanding of agent state and control flows. Transitioning to LangGraph provides a robust, production-ready StateGraph capable of async pausing (for HITL) and deterministic branching.
**Tradeoff**: LangGraph introduces an abstraction layer that can be harder to debug, but pays off in complex looping logic.

## Why Benchmark-Based Evaluation?
**Problem**: LLMs often confidently propose optimizations that actually degrade performance.
**Decision**: Objective before-and-after Puppeteer benchmarks.
**Reason**: Forces empirical validation. If LCP or render duration doesn't improve, the patch is reverted, ensuring zero regressions.
**Tradeoff**: Slower iteration cycles since each patch must trigger a browser automation run.

## Why Human-In-The-Loop (HITL)?
**Problem**: Agents can make destructive or sweeping changes (e.g., dependency updates).
**Decision**: Configurable risk-based pausing.
**Reason**: Ensures that "MEDIUM" or "HIGH" risk optimizations require manual approval via the dashboard before the patch is applied.
**Tradeoff**: Blocks complete automation for complex tasks, but provides essential safety.

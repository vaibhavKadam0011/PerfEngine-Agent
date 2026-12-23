# JavaScript Computation Performance

## Main Thread Blocking
JavaScript runs on a single main thread. Synchronous, heavy computations (like parsing massive JSON, complex math, or deeply nested array iterations) block the main thread. This causes the UI to freeze and registers as a "Long Task" (tasks > 50ms).

## Mitigation Strategies
- **Web Workers**: Offload heavy mathematical or data-processing tasks to a background thread using Web Workers.
- **Chunking / Yielding**: Break large tasks into smaller chunks and yield back to the main thread using `setTimeout` or `requestIdleCallback`.
- **Algorithmic Efficiency**: Optimize the data structure (e.g., using a Set/Map for O(1) lookups instead of O(N) Array.find).

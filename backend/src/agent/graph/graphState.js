import { Annotation } from '@langchain/langgraph';

// This graph state mirrors our existing Agent State to remain compatible with dashboard and RAG.
export const GraphState = Annotation.Root({
  taskId: Annotation(),
  status: Annotation(),
  goal: Annotation(),
  projectPath: Annotation(),
  iteration: Annotation(),
  maxAttempts: Annotation(),
  currentAttempt: Annotation(),
  currentStep: Annotation(),
  baselineMetrics: Annotation(),
  currentMetrics: Annotation(),
  astFindings: Annotation(),
  optimizationCandidates: Annotation(),
  selectedCandidate: Annotation(),
  approvalRequired: Annotation(),
  approvalStatus: Annotation(),
  approvalRequest: Annotation(),
  patch: Annotation(),
  testResults: Annotation(),
  benchmarkResults: Annotation(),
  evaluation: Annotation(),
  failedAttempts: Annotation(),
  executionHistory: Annotation(),
  errors: Annotation(),
  // Langgraph specific loop flag
  shouldContinue: Annotation()
});

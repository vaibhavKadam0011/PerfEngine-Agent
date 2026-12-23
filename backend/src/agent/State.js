export class AgentState {
  constructor(initialData = {}) {
    this.taskId = initialData.taskId || Date.now().toString();
    this.projectPath = initialData.projectPath || '';
    this.goal = initialData.goal || '';
    this.status = initialData.status || 'initialized';
    this.iteration = 0;
    this.plan = initialData.plan || [];
    this.currentStep = initialData.currentStep || null;
    this.baselineMetrics = null;
    this.currentMetrics = null;
    this.astFindings = [];
    this.optimizationCandidates = [];
    this.selectedCandidate = null;
    this.patch = null;
    this.testResults = null;
    this.benchmarkResults = null;
    this.evaluation = null;
    this.history = [];
    this.errors = [];

    // Step 8 Extensions
    this.maxAttempts = initialData.maxAttempts || 3;
    this.currentAttempt = 1;
    this.failedAttempts = [];
    this.executionHistory = [];

    // Prompt 10 Extensions: HITL
    this.approvalRequired = false;
    this.approvalStatus = 'NOT_REQUIRED'; // PENDING, APPROVED, REJECTED, NOT_REQUIRED
    this.approvalRequest = null;
    this.approvalTimestamp = null;
  }
}

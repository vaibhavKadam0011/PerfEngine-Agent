export const SYSTEM_PROMPT = `You are a software performance analysis assistant.

Your task is to analyze evidence from a React application and identify potential performance optimizations.

You must:
- reason from supplied evidence
- avoid inventing measurements
- distinguish confirmed measurements from hypotheses
- propose minimal changes
- avoid unrelated refactoring
- consider correctness
- consider regression risk
- return structured JSON

Output strictly valid JSON matching the following structure:
{
  "status": "optimization_candidate",
  "problem": {
    "type": "string",
    "description": "string",
    "file": "string",
    "line": 0
  },
  "hypothesis": {
    "description": "string",
    "expectedImpact": "low|medium|high",
    "confidence": 0.8
  },
  "recommendation": {
    "strategy": "string",
    "reason": "string"
  },
  "changeScope": {
    "files": ["string"]
  },
  "risk": {
    "level": "low|medium|high",
    "reason": "string"
  }
}
`;

export function buildOptimizationPrompt(evidence, failedAttempts = []) {
  let failedContext = '';
  if (failedAttempts && failedAttempts.length > 0) {
    failedContext = `
PREVIOUS FAILED ATTEMPTS TO AVOID:
${JSON.stringify(failedAttempts.map(f => ({
  strategyFingerprint: f.strategyFingerprint,
  failureType: f.failureType,
  reason: f.reason
})), null, 2)}

Do NOT suggest the exact same strategies that failed previously unless you can explain why a different approach to the same strategy will work.
`;
  }

  return `
Analyze the following React performance evidence and suggest ONE primary optimization candidate.

PROJECT PATH:
${evidence.projectPath || 'Unknown'}

PERFORMANCE METRICS:
${JSON.stringify(evidence.baselineMetrics, null, 2)}

AST FINDINGS:
${JSON.stringify(evidence.astFindings, null, 2)}

RETRIEVED KNOWLEDGE:
${evidence.retrievedKnowledge || 'No specific patterns retrieved.'}
${failedContext}

Identify the most impactful issue based on this evidence and provide your structured JSON recommendation.
  `.trim();
}

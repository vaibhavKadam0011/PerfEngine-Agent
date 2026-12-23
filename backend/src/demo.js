import { Agent } from './agent/Agent.js';
import { registerTool, registry } from './tools/toolRegistry.js';
import { readFileTool, listFilesTool } from './tools/fileTools.js';
import { analyzeAstTool } from './tools/astTools.js';
import { profileAppTool } from './tools/profilerTools.js';
import { patchCodeTool, revertPatchTool } from './tools/patchTools.js';
import { runTestsTool } from './tools/testTools.js';
import { evaluateTool } from './tools/evaluateTools.js';
import { reflectTool } from './tools/reflectionTools.js';
import { replanTool } from './tools/replanTools.js';

// Clear and register tools
registry.clear();
registerTool(readFileTool);
registerTool(listFilesTool);
registerTool(analyzeAstTool);
registerTool(profileAppTool);
registerTool(patchCodeTool);
registerTool(revertPatchTool);
registerTool(runTestsTool);
registerTool(evaluateTool);
registerTool(reflectTool);
registerTool(replanTool);

// Mock Optimize tool to fail first, then succeed
let attemptCounter = 1;
export const mockOptimizeTool = {
  name: 'optimize',
  description: 'Mock optimizer',
  permission: 'read',
  async execute(args, context) {
    if (attemptCounter === 1) {
      attemptCounter++;
      return { candidate: { problem: { file: 'Dashboard.jsx' }, recommendation: { strategy: 'bad-strategy' } } };
    }
    return { candidate: { problem: { file: 'Dashboard.jsx' }, recommendation: { strategy: 'good-strategy' } } };
  }
};
registerTool(mockOptimizeTool);

// Mock benchmark tool to fail first (no improvement), then succeed
export const mockBenchmarkTool = {
  name: 'benchmark',
  description: 'Mock benchmark',
  permission: 'read',
  async execute(args, context) {
    // Attempt 1 fails evaluation (no improvement)
    if (context.state.currentAttempt === 1) {
      return { navigation: { totalLoadTime: 200 } }; // Same as baseline mock
    }
    // Attempt 2 succeeds (20% improvement, totalLoadTime 150 < 200)
    return { navigation: { totalLoadTime: 150 } };
  }
};
registerTool(mockBenchmarkTool);

async function runDemo() {
  console.log("Starting PerfEngine-Agent Extended Demo...\\n");
  
  const agent = new Agent({ maxIterations: 30 });
  
  agent.on('event', (event) => {
    if (event.type === 'DECISION_MADE') {
      const isFinish = event.decision.action === 'finish';
      console.log(`[AGENT] Attempt ${agent.state.currentAttempt} - Decision: ${isFinish ? 'FINISH' : event.decision.action.toUpperCase()}`);
    } else if (event.type === 'AGENT_FINISHED') {
      console.log(`[AGENT] Finished with status: ${event.status}`);
    }
  });

  const finalState = await agent.run('Analyze and optimize', process.cwd());
  
  console.log("\\nDemo completed successfully.");
  console.log(`Final Status: ${finalState.status}`);
  console.log(`Failed Attempts Logged: ${finalState.failedAttempts.length}`);
  if (finalState.failedAttempts.length > 0) {
    console.log(`Failure Reason: ${finalState.failedAttempts[0].reason}`);
  }
}

runDemo().catch(console.error);

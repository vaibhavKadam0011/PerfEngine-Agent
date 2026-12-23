import { getTool } from '../../tools/toolRegistry.js';
import { Evaluator } from '../Evaluator.js';

async function executeTool(toolName, args, state) {
  const tool = getTool(toolName);
  if (!tool) throw new Error(`Tool ${toolName} not found`);
  return await tool.execute(args, { projectPath: state.projectPath, state });
}

export async function profileNode(state) {
  const result = await executeTool('profile_app', { url: 'http://localhost:5174' }, state);
  return { baselineMetrics: result, currentStep: 'PROFILE' };
}

export async function analyzeNode(state) {
  const result = await executeTool('analyze_ast', { targetFile: 'src/components/Chart.jsx' }, state);
  return { astFindings: result.findings, currentStep: 'ANALYZE' };
}

export async function optimizeNode(state) {
  // Implicitly uses RAG if we inject it in optimizeTools
  const result = await executeTool('optimize', { targetFile: 'src/components/Chart.jsx' }, state);
  
  if (!result.success) {
    return {
      errors: [...(state.errors || []), `Optimization failed: ${result.error}`],
      currentStep: 'OPTIMIZE'
    };
  }

  return { 
    optimizationCandidates: [...(state.optimizationCandidates || []), result.candidate],
    currentStep: 'OPTIMIZE'
  };
}

export async function patchNode(state) {
  const candidate = state.optimizationCandidates[state.optimizationCandidates.length - 1];
  if (!candidate) {
    return { errors: [...(state.errors || []), 'No optimization candidate available for patching'], currentStep: 'PATCH' };
  }

  // Determine the target file from the candidate
  const targetFile = (candidate.changeScope && candidate.changeScope.files && candidate.changeScope.files[0]) 
    || (candidate.problem && candidate.problem.file) 
    || 'src/components/Chart.jsx';

  // Read the original source code
  const fs = await import('fs/promises');
  const path = await import('path');
  const fullPath = path.default.resolve(state.projectPath, targetFile);
  
  let originalCode;
  try {
    originalCode = await fs.default.readFile(fullPath, 'utf8');
  } catch (err) {
    return { errors: [...(state.errors || []), `Cannot read target file ${targetFile}: ${err.message}`], currentStep: 'PATCH' };
  }

  // Use the LLM to generate the patched code
  const { generate } = await import('../../llm/ollama.js');
  const patchPrompt = `You are a React performance optimization expert.

Apply the following optimization to this React component source code:

OPTIMIZATION STRATEGY: ${candidate.recommendation.strategy}
REASON: ${candidate.recommendation.reason}
PROBLEM: ${candidate.problem.description}

ORIGINAL SOURCE CODE:
\`\`\`jsx
${originalCode}
\`\`\`

RULES:
- Return ONLY the complete modified source code
- Do NOT include markdown fences or explanations
- Preserve all existing functionality
- Only apply the specific optimization described above
- Ensure the code is valid JSX that will compile without errors`;

  const { response: newCode, error: llmError } = await generate(patchPrompt, {
    system: 'You are a code generation assistant. Output ONLY valid JSX source code with no markdown formatting, no explanations, and no code fences.',
    temperature: 0.1
  });

  if (llmError || !newCode) {
    return { errors: [...(state.errors || []), `LLM failed to generate patch: ${llmError}`], currentStep: 'PATCH' };
  }

  // Clean any accidental markdown fences from the response
  let cleanCode = newCode;
  
  // Try to match a markdown code block
  const codeBlockMatch = cleanCode.match(/```(?:jsx|js|javascript|tsx|ts)?\s*\n([\s\S]*?)\n```/);
  if (codeBlockMatch) {
    cleanCode = codeBlockMatch[1];
  } else {
    cleanCode = cleanCode.trim();
    if (cleanCode.startsWith('```')) {
      cleanCode = cleanCode.replace(/^```(?:jsx|js|javascript|tsx|ts)?\s*\n?/, '').replace(/\n?```\s*$/, '');
    }
  }

  const result = await executeTool('patch_code', { file: targetFile, newCode: cleanCode }, state);
  return { patch: result, currentStep: 'PATCH' };
}

export async function testNode(state) {
  const result = await executeTool('run_tests', {}, state);
  return { testResults: result, currentStep: 'TEST' };
}

export async function benchmarkNode(state) {
  const result = await executeTool('benchmark', { url: 'http://localhost:5174' }, state);
  return { benchmarkResults: result, currentMetrics: result, currentStep: 'BENCHMARK' };
}

export async function evaluateNode(state) {
  const evaluator = new Evaluator();
  const result = evaluator.evaluate(state);
  return { evaluation: result, currentStep: 'EVALUATE' };
}

export async function revertNode(state) {
  if (state.patch && state.patch.backupPath && state.patch.originalPath) {
    await executeTool('revert_patch', { 
      backupPath: state.patch.backupPath, 
      originalFile: state.patch.originalPath 
    }, state);
  }
  return { patch: null, currentStep: 'REVERT' };
}

export async function reflectNode(state) {
  const result = await executeTool('reflect', {}, state);
  return { 
    failedAttempts: [...(state.failedAttempts || []), result],
    currentStep: 'REFLECT' 
  };
}

export async function replanNode(state) {
  const result = await executeTool('replan', {}, state);
  return {
    patch: null,
    testResults: null,
    benchmarkResults: null,
    evaluation: null,
    approvalStatus: 'NOT_REQUIRED',
    currentAttempt: (state.currentAttempt || 1) + 1,
    currentStep: 'REPLAN'
  };
}

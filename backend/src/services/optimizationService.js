import { generate } from '../llm/ollama.js';
import { SYSTEM_PROMPT, buildOptimizationPrompt } from '../llm/prompts.js';

function extractJson(text) {
  // Handle markdown wrapped JSON
  const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (match) {
    return match[1];
  }
  
  // Find first { and last }
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return text.substring(firstBrace, lastBrace + 1);
  }
  
  return text;
}

export async function analyzePerformance(evidence) {
  if (!evidence || (!evidence.project && !evidence.projectPath)) {
    return { success: false, error: 'Invalid evidence structure provided.' };
  }

  const prompt = buildOptimizationPrompt(evidence);
  
  const { response, error } = await generate(prompt, {
    system: SYSTEM_PROMPT,
    format: 'json',
    temperature: 0.1
  });

  if (error) {
    return { success: false, error: `Ollama connection error: ${error}` };
  }

  try {
    const rawJson = extractJson(response);
    const parsed = JSON.parse(rawJson);

    // Basic validation of required fields
    if (!parsed.status || !parsed.problem || !parsed.recommendation) {
      return { success: false, error: 'Model response missing required structured fields.', raw: parsed };
    }

    return { success: true, candidate: parsed };
  } catch (parseError) {
    return { success: false, error: `Failed to parse JSON response: ${parseError.message}`, raw: response };
  }
}

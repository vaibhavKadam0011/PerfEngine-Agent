import { registerTool, ToolPermissions } from './toolRegistry.js';
import { analyzePerformance } from '../services/optimizationService.js';
import { KnowledgeService } from '../services/knowledgeService.js';
import path from 'path';

const knowledge = new KnowledgeService(path.resolve(process.cwd(), '../knowledge'));

export const optimizeTool = {
  name: 'optimize',
  description: 'Propose a code patch to improve performance',
  permission: ToolPermissions.GENERATE,
  execute: async (args, context) => {
    // RAG Injection
    const patterns = knowledge.searchKnowledge('react performance memoization calculation rendering', { topN: 3 });
    const enrichedContext = {
      ...context.state,
      retrievedKnowledge: patterns.map(p => `Source: ${p.source}\n${p.content}`).join('\n\n')
    };

    const result = await analyzePerformance(enrichedContext);
    return result;
  }
};

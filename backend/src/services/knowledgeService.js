import fs from 'fs';
import path from 'path';

// Simple deterministic lexical search for MVP
export class KnowledgeService {
  constructor(knowledgeDir) {
    this.knowledgeDir = knowledgeDir;
  }

  // Recursively find all .md files
  _findMarkdownFiles(dir) {
    let results = [];
    if (!fs.existsSync(dir)) return results;
    
    const list = fs.readdirSync(dir);
    for (const file of list) {
      const filePath = path.resolve(dir, file);
      const stat = fs.statSync(filePath);
      if (stat && stat.isDirectory()) {
        results = results.concat(this._findMarkdownFiles(filePath));
      } else if (file.endsWith('.md')) {
        results.push(filePath);
      }
    }
    return results;
  }

  // Very basic lexical search function
  searchKnowledge(query, options = { topN: 3 }) {
    if (!query || typeof query !== 'string') return [];

    const files = this._findMarkdownFiles(this.knowledgeDir);
    const keywords = query.toLowerCase().split(/\s+/).filter(k => k.length > 2);
    
    if (keywords.length === 0) return [];

    const scoredPassages = [];

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf-8');
      
      // Split into sections or paragraphs
      const sections = content.split(/\n##\s+/);
      
      for (const section of sections) {
        let score = 0;
        const lowerSection = section.toLowerCase();
        
        for (const keyword of keywords) {
          if (lowerSection.includes(keyword)) {
            // Count occurrences
            const regex = new RegExp(keyword, 'g');
            const count = (lowerSection.match(regex) || []).length;
            score += count;
          }
        }

        if (score > 0) {
          // Add context if it was split by ##
          const displayContent = section.startsWith('#') ? section : '## ' + section;
          scoredPassages.push({
            source: path.relative(process.cwd(), file),
            score,
            content: displayContent.trim().substring(0, 500) // limit size
          });
        }
      }
    }

    // Sort by score descending
    scoredPassages.sort((a, b) => b.score - a.score);

    return scoredPassages.slice(0, options.topN);
  }
}

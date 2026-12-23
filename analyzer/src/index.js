import { parseSource } from './parser/parser.js';
import { analyzeAST } from './traversal/traverse.js';
import expensiveRender from './detectors/expensiveRender.js';
import inlineHandlers from './detectors/inlineHandlers.js';
import largeList from './detectors/largeList.js';

const defaultDetectors = [
  expensiveRender,
  inlineHandlers,
  largeList
];

export function analyzeCode(code, filename = 'unknown.jsx') {
  const ast = parseSource(code);
  return analyzeAST(ast, filename, defaultDetectors);
}

import traverse from '@babel/traverse';

const babelTraverse = traverse.default || traverse;

export function analyzeAST(ast, filename, detectors) {
  const findings = [];

  const context = {
    report(finding) {
      findings.push({
        ...finding,
        file: filename,
      });
    }
  };

  const visitors = {};
  
  for (const detector of detectors) {
    const detectorVisitors = detector.createVisitor(context);
    for (const [nodeType, handler] of Object.entries(detectorVisitors)) {
      if (!visitors[nodeType]) {
        visitors[nodeType] = [];
      }
      visitors[nodeType].push(handler);
    }
  }

  const mergedVisitor = {};
  for (const [nodeType, handlers] of Object.entries(visitors)) {
    mergedVisitor[nodeType] = (path) => {
      for (const handler of handlers) {
        handler(path);
      }
    };
  }

  babelTraverse(ast, mergedVisitor);

  return findings;
}

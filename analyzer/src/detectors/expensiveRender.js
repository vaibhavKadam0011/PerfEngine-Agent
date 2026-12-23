export default {
  createVisitor(context) {
    return {
      CallExpression(path) {
        // Detect calculation calls in React function components
        const funcComponent = path.findParent(p => p.isFunctionDeclaration() || p.isArrowFunctionExpression());
        
        if (funcComponent) {
           let isComponent = false;
           if (funcComponent.isFunctionDeclaration() && funcComponent.node.id) {
             isComponent = /^[A-Z]/.test(funcComponent.node.id.name);
           } else if (funcComponent.isArrowFunctionExpression() && funcComponent.parentPath.isVariableDeclarator()) {
             isComponent = /^[A-Z]/.test(funcComponent.parentPath.node.id.name);
           }
           
           if (isComponent) {
             const insideHook = path.findParent(p => {
               if (p.isCallExpression() && p.node.callee.name) {
                 return ['useEffect', 'useMemo', 'useCallback'].includes(p.node.callee.name);
               }
               return false;
             });
             
             if (!insideHook) {
               const calleeName = path.node.callee.name;
               if (calleeName && (calleeName.toLowerCase().includes('calculate') || calleeName.toLowerCase().includes('expensive'))) {
                 context.report({
                   type: "optimization-candidate",
                   rule: "expensive-render-calculation",
                   line: path.node.loc?.start?.line,
                   message: `Potentially expensive calculation '${calleeName}' called during render. Consider wrapping in useMemo.`,
                   severity: "medium"
                 });
               }
             }
           }
        }
      }
    };
  }
};

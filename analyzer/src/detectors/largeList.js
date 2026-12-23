export default {
  createVisitor(context) {
    return {
      CallExpression(path) {
        if (path.node.callee.type === 'MemberExpression') {
          const property = path.node.callee.property;
          if (property.name === 'map') {
            const isJSX = path.findParent(p => p.isJSXExpressionContainer());
            if (isJSX) {
              context.report({
                type: "optimization-candidate",
                rule: "large-list/rendering",
                line: path.node.loc?.start?.line,
                message: `Array .map() rendering detected. If this list is large, consider virtualization.`,
                severity: "medium"
              });
            }
          }
        }
      }
    };
  }
};

export default {
  createVisitor(context) {
    return {
      JSXAttribute(path) {
        const name = path.node.name.name;
        if (name && name.startsWith('on')) {
          const value = path.node.value;
          if (value && value.type === 'JSXExpressionContainer') {
            const expression = value.expression;
            if (expression.type === 'ArrowFunctionExpression' || expression.type === 'FunctionExpression') {
              context.report({
                type: "optimization-candidate",
                rule: "inline-handler",
                line: path.node.loc?.start?.line,
                message: `Inline event handler '${name}' detected. This creates a new function on every render.`,
                severity: "low"
              });
            }
          }
        }
      }
    };
  }
};

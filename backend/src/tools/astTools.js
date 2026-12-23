export const analyzeAstTool = {
  name: 'analyze_ast',
  description: 'Analyze AST for performance issues',
  permission: 'read',
  async execute(args, context) {
    return { findings: [{ type: 'optimization-candidate', rule: 'expensive-render-calculation', file: args.targetFile || (args.files ? args.files[0] : 'unknown.jsx') }] };
  }
};

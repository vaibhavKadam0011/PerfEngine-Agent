export const replanTool = {
  name: 'replan',
  description: 'Re-plan for a new optimization attempt',
  permission: 'read',
  async execute(args, context) {
    // Increment attempt counter handled in agent/state update, but we return a signal
    return { replanned: true, nextAttempt: context.state.currentAttempt + 1 };
  }
};

import { Reflection } from '../agent/Reflection.js';

export const reflectTool = {
  name: 'reflect',
  description: 'Reflect on a failed optimization to classify the failure',
  permission: 'read',
  async execute(args, context) {
    const reflection = new Reflection();
    const result = reflection.reflect(context.state);
    return result;
  }
};

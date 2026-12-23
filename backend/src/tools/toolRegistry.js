export const registry = new Map();

export const ToolPermissions = {
  READ: 'READ',
  GENERATE: 'GENERATE',
  WRITE: 'WRITE',
  VALIDATE: 'VALIDATE',
  VERSION_CONTROL: 'VERSION_CONTROL',
  HIGH_RISK: 'HIGH_RISK'
};

export function registerTool(toolDef) {
  if (!toolDef || !toolDef.name || !toolDef.permission) {
    throw new Error('Invalid tool definition');
  }
  
  if (toolDef.permission === ToolPermissions.HIGH_RISK) {
    throw new Error('HIGH_RISK tools cannot be registered for autonomous use');
  }
  
  registry.set(toolDef.name, toolDef);
}

export function getTool(name) {
  return registry.get(name);
}

export function getAllTools() {
  return Array.from(registry.values());
}

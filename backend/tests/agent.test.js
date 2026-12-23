import { describe, it, expect, beforeEach } from 'vitest';
import { AgentState } from '../src/agent/State.js';
import { Planner } from '../src/agent/Planner.js';
import { Evaluator } from '../src/agent/Evaluator.js';
import { Agent } from '../src/agent/Agent.js';
import { registerTool, getTool, registry, ToolPermissions } from '../src/tools/toolRegistry.js';
import { readFileTool } from '../src/tools/fileTools.js';
import path from 'path';

describe('Agent Core', () => {
  beforeEach(() => {
    registry.clear();
  });

  it('State is serializable and explicit', () => {
    const state = new AgentState({ goal: 'test' });
    expect(state.goal).toBe('test');
    expect(state.status).toBe('initialized');
    expect(state.iteration).toBe(0);
    expect(JSON.stringify(state)).toContain('test');
  });

  it('Planner decides PROFILE when no baseline exists', () => {
    const state = new AgentState();
    const planner = new Planner();
    const decision = planner.decide(state);
    expect(decision.action).toBe('profile_app');
  });

  it('Planner decides ANALYZE when baseline exists but no AST findings', () => {
    const state = new AgentState();
    state.baselineMetrics = {};
    const planner = new Planner();
    const decision = planner.decide(state);
    expect(decision.action).toBe('analyze_ast');
  });

  it('Tool Registration allows lookup', () => {
    const dummyTool = { name: 'dummy', permission: ToolPermissions.READ, execute: async () => {} };
    registerTool(dummyTool);
    expect(getTool('dummy')).toBeDefined();
  });

  it('Tool rejects path traversal', async () => {
    const context = { projectPath: '/safe/workspace' };
    const args = { path: '../../etc/passwd' };
    
    let err = null;
    try {
      await readFileTool.execute(args, context);
    } catch (e) {
      err = e;
    }
    expect(err).toBeDefined();
    expect(err.message).toContain('Path traversal');
  });

  it('Agent iteration limit', async () => {
    const agent = new Agent({ maxIterations: 1 });
    registerTool({
      name: 'profile_app',
      permission: ToolPermissions.READ,
      execute: async () => ({ status: 'ok' })
    });
    
    const state = await agent.run('test', '/');
    expect(state.iteration).toBe(1);
    expect(state.status).toBe('ERROR');
    expect(state.errors).toContain('Max iterations reached');
  });

  it('Agent captures events', async () => {
    const agent = new Agent({ maxIterations: 2 });
    registerTool({
      name: 'profile_app',
      permission: ToolPermissions.READ,
      execute: async () => ({ status: 'ok' })
    });
    registerTool({ name: 'analyze_ast', permission: ToolPermissions.READ, execute: async () => ({ findings: [{}] }) });
    registerTool({ name: 'optimize', permission: ToolPermissions.GENERATE, execute: async () => ({ candidate: {} }) });
    
    let events = [];
    agent.on('event', e => events.push(e));

    await agent.run('test', '/');
    
    expect(events.map(e => e.type)).toContain('AGENT_STARTED');
    expect(events.map(e => e.type)).toContain('DECISION_MADE');
    expect(events.map(e => e.type)).toContain('AGENT_ERROR');
  });
});

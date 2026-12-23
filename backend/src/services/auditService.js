import { Agent } from '../agent/Agent.js';
import { LangGraphRunner } from '../agent/LangGraphRunner.js';
import { broadcast } from '../server/websocket.js';
import fs from 'fs';
import path from 'path';

const AUDITS_DIR = path.resolve(process.cwd(), '../sandbox/audits');
if (!fs.existsSync(AUDITS_DIR)) fs.mkdirSync(AUDITS_DIR, { recursive: true });

function saveSnapshot(taskId, state) {
  try {
    const file = path.join(AUDITS_DIR, `${taskId}.json`);
    fs.writeFileSync(file, JSON.stringify(state, null, 2));
  } catch (e) {
    console.error(`Failed to save audit ${taskId}:`, e.message);
  }
}

const audits = new Map();

export function createAudit(config) {
  const taskId = `task-${Date.now()}`;
  const auditState = {
    taskId,
    status: 'CREATED',
    goal: config.goal || 'Improve React performance',
    projectPath: config.projectPath,
    startedAt: null,
    finishedAt: null,
    agentState: null,
    agent: null
  };
  audits.set(taskId, auditState);
  return { taskId, status: auditState.status };
}

export async function startAudit(taskId) {
  const audit = audits.get(taskId);
  if (!audit) throw new Error('Audit not found');
  if (audit.status === 'RUNNING') throw new Error('Audit is already running');

  audit.status = 'RUNNING';
  audit.startedAt = new Date().toISOString();
  // Prompt 10: Use LangGraph orchestration instead of custom Agent
  audit.agent = new LangGraphRunner({ maxIterations: 30 });

  // Connect agent events to websocket broadcast and update local agentState reference
  audit.agent.on('event', (event) => {
    // Update local snapshot reference
    audit.agentState = audit.agent.state;

    // Persist Snapshot
    saveSnapshot(taskId, audit.agentState);

    // Broadcast to dashboard
    broadcast(taskId, {
      type: 'AGENT_EVENT',
      taskId,
      event
    });

    if (event.type === 'AGENT_FINISHED' || event.type === 'AGENT_ERROR') {
      audit.status = event.status || 'FINISHED';
      audit.finishedAt = new Date().toISOString();
      
      // Send a final STATE_SYNC so the frontend gets the complete state
      const finalState = getAudit(taskId);
      if (finalState) {
        broadcast(taskId, {
          type: 'AGENT_EVENT',
          taskId,
          event: { type: 'STATE_SYNC', state: finalState }
        });
      }
    }
  });

  // Start asynchronously without blocking
  audit.agent.run(audit.goal, audit.projectPath).catch(err => {
    console.error(`Agent run failed for ${taskId}:`, err);
    audit.status = 'ERROR';
    audit.finishedAt = new Date().toISOString();
    broadcast(taskId, {
      type: 'AGENT_EVENT',
      taskId,
      event: { type: 'AGENT_ERROR', error: err.message }
    });
  });

  return { taskId, status: audit.status };
}

export function getAudit(taskId) {
  const audit = audits.get(taskId);
  if (!audit) return null;

  // Return sanitized snapshot
  const state = audit.agentState;
  
  if (!state) {
    return {
      taskId,
      status: audit.status,
      iteration: 0,
      currentStep: 'INITIALIZING'
    };
  }

  return {
    taskId,
    status: audit.status,
    iteration: state.iteration,
    currentStep: state.executionHistory && state.executionHistory.length > 0 ? state.executionHistory[state.executionHistory.length - 1].step : (state.currentStep || 'INITIALIZING'),
    baselineMetrics: state.baselineMetrics || {},
    currentMetrics: state.benchmarkResults || {},
    astFindings: state.astFindings || [],
    optimizationCandidates: state.optimizationCandidates || [],
    selectedCandidate: state.patch ? { patchId: state.patch.patchId } : null,
    patch: state.patch || null,
    testResults: state.testResults || null,
    benchmarkResults: state.benchmarkResults || null,
    evaluation: state.evaluation || null,
    approvalStatus: state.approvalStatus || 'NOT_REQUIRED',
    history: state.executionHistory || [],
    errors: state.errors || []
  };
}

export function getAudits() {
  return Array.from(audits.values()).map(a => ({
    taskId: a.taskId,
    status: a.status,
    goal: a.goal,
    startedAt: a.startedAt,
    finishedAt: a.finishedAt
  }));
}

export function cancelAudit(taskId) {
  const audit = audits.get(taskId);
  if (!audit) throw new Error('Audit not found');

  if (audit.status === 'RUNNING' && audit.agent) {
    // Safely set the status to force the agent loop to stop at the next iteration
    audit.agent.state.status = 'CANCELLED';
    audit.status = 'CANCELLED';
    audit.finishedAt = new Date().toISOString();

    broadcast(taskId, {
      type: 'AGENT_EVENT',
      taskId,
      event: { type: 'AGENT_FINISHED', status: 'CANCELLED' }
    });
  }

  return { taskId, status: audit.status };
}

// Prompt 10: Handle HITL Approval
export function handleApproval(taskId, decision) {
  const audit = audits.get(taskId);
  if (!audit) throw new Error('Audit not found');
  
  const state = audit.agentState || (audit.agent && audit.agent.state);
  if (!state) throw new Error('Agent state not initialized');
  
  // Remove PENDING check since we use NodeInterrupt

  state.approvalStatus = decision;
  
  // Inform dashboard
  import('../server/websocket.js').then(({ broadcast }) => {
    broadcast(taskId, {
      type: 'AGENT_EVENT',
      taskId,
      event: { type: 'APPROVAL_DECISION', decision }
    });
  });

  // Resume the agent if it was waiting (Custom Agent logic)
  if (audit.agent && typeof audit.agent.resume === 'function') {
    audit.agent.resume();
  }

  return { taskId, approvalStatus: state.approvalStatus };
}

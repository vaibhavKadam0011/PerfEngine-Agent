import { AgentState } from './State.js';
import { Planner } from './Planner.js';
import { Evaluator } from './Evaluator.js';
import { getTool } from '../tools/toolRegistry.js';
import EventEmitter from 'events';

export class Agent extends EventEmitter {
  constructor(config = {}) {
    super();
    this.maxIterations = config.maxIterations || 15;
    this.planner = new Planner();
    this.evaluator = new Evaluator();
    this.state = null;
  }

  async run(goal, projectPath) {
    this.state = new AgentState({ goal, projectPath, status: 'running' });
    this.emitEvent('AGENT_STARTED', { goal, projectPath });

    while (this.state.status === 'running' && this.state.iteration < this.maxIterations) {
      try {
        const decision = this.planner.decide(this.state);
        this.emitEvent('DECISION_MADE', { decision });

        if (decision.action === 'finish') {
          if (this.state.currentAttempt > this.state.maxAttempts) {
             this.state.status = 'NO_SUCCESSFUL_OPTIMIZATION';
          } else if (this.state.evaluation?.decision === 'KEEP') {
             this.state.status = 'SUCCESS';
          } else {
             this.state.status = 'finished'; // Generic
          }
          break;
        }

        const tool = getTool(decision.action);
        if (!tool) {
          throw new Error(`Tool not found: ${decision.action}`);
        }

        this.emitEvent('TOOL_STARTED', { tool: tool.name });
        
        const startTime = Date.now();
        const result = await tool.execute(decision.arguments, { projectPath, state: this.state });
        const duration = Date.now() - startTime;

        const observation = {
          tool: tool.name,
          success: true,
          result,
          timestamp: new Date().toISOString(),
          duration
        };

        this.emitEvent('TOOL_COMPLETED', { tool: tool.name, summary: 'Tool executed successfully' });

        this.updateState(decision, observation);
        this.emitEvent('STATE_UPDATED', { iteration: this.state.iteration, attempt: this.state.currentAttempt });

      } catch (err) {
        this.state.errors.push(err.message);
        this.emitEvent('TOOL_FAILED', { error: err.message });
        this.state.status = 'ERROR';
      }

      this.state.iteration++;
    }

    if (this.state.iteration >= this.maxIterations && this.state.status === 'running') {
      this.state.status = 'ERROR';
      this.state.errors.push('Max iterations reached');
    }

    const eventName = this.state.status === 'ERROR' ? 'AGENT_ERROR' : 'AGENT_FINISHED';
    this.emitEvent(eventName, { status: this.state.status });
    return this.state;
  }

  updateState(decision, observation) {
    this.state.history.push(observation);
    this.state.executionHistory.push({ step: decision.action.toUpperCase(), status: 'completed' });

    if (decision.action === 'profile_app') {
      this.state.baselineMetrics = observation.result;
    } else if (decision.action === 'analyze_ast') {
      this.state.astFindings = observation.result.findings;
    } else if (decision.action === 'optimize') {
      this.state.optimizationCandidates.push(observation.result.candidate);
    } else if (decision.action === 'patch_code') {
      this.state.patch = observation.result;
    } else if (decision.action === 'run_tests') {
      this.state.testResults = observation.result;
    } else if (decision.action === 'benchmark') {
      this.state.benchmarkResults = observation.result;
    } else if (decision.action === 'evaluate') {
      this.state.evaluation = observation.result;
    } else if (decision.action === 'revert_patch') {
      this.state.reverted = true;
    } else if (decision.action === 'reflect') {
      this.state.failedAttempts.push(observation.result);
    } else if (decision.action === 'replan') {
      // Clear temporary state for the next attempt
      this.state.patch = null;
      this.state.testResults = null;
      this.state.benchmarkResults = null;
      this.state.evaluation = null;
      this.state.reverted = false;
      this.state.currentAttempt++;
    }
  }

  emitEvent(type, payload = {}) {
    this.emit('event', {
      type,
      timestamp: new Date().toISOString(),
      ...payload
    });
  }
}

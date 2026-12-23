import { EventEmitter } from 'events';
import { createAgentGraph } from './graph/graph.js';
import { AgentState } from './State.js';
import { MemorySaver } from '@langchain/langgraph';

export class LangGraphRunner extends EventEmitter {
  constructor(config = {}) {
    super();
    this.checkpointer = new MemorySaver();
    this.graph = createAgentGraph(this.checkpointer);
    this.maxIterations = config.maxIterations || 15;
    this.state = null;
    this._resumePromise = null;
    this._resumeResolve = null;
  }

  async run(goal, projectPath) {
    this.state = new AgentState({ goal, projectPath, status: 'running' });
    this.emitEvent('AGENT_STARTED', { goal, projectPath });

    let currentState = this.state;
    const runConfig = { configurable: { thread_id: `thread-${Date.now()}` }, recursionLimit: this.maxIterations };
    let streamPayload = currentState;
    
    while (currentState.status === 'running') {
      try {
        console.log('[DEBUG] Starting stream iteration...');
        let yielded = false;
        const stream = await this.graph.stream(streamPayload, runConfig);
        console.log('[DEBUG] Stream created. Pulling chunks...');
        for await (const chunk of stream) {
          console.log('[DEBUG] Pulled chunk:', Object.keys(chunk)[0]);
          yielded = true;
          const nodeName = Object.keys(chunk)[0];
          if (nodeName === '__interrupt__') {
            // LangGraph threw NodeInterrupt
            this.emitEvent('APPROVAL_REQUIRED', { risk: 'MEDIUM' });
            
            await this._waitForResume();
            
            // Sync any mutations made to this.state (like approvalStatus) into currentState
            currentState.approvalStatus = this.state.approvalStatus;
            
            // Inject state
            await this.graph.updateState(runConfig, { approvalStatus: currentState.approvalStatus }, 'wait_for_approval');
            
            break;
          }
          
          const nodeState = chunk[nodeName];
          currentState = { ...currentState, ...nodeState };
          // Keep this.state updated so external services can read/mutate it
          this.state = currentState;
          
          if (currentState.currentStep) {
            currentState.executionHistory = currentState.executionHistory || [];
            currentState.executionHistory.push({
              step: currentState.currentStep,
              status: 'SUCCESS',
              timestamp: new Date().toISOString()
            });
            this.emitEvent('STEP_COMPLETE', { step: currentState.currentStep, state: currentState });
          }
          
          if (nodeName !== 'wait_for_approval' && nodeName !== '__interrupt__') {
            this.emitEvent('TOOL_COMPLETED', { tool: nodeName, summary: `Completed ${nodeName}` });
            this.emitEvent('STATE_UPDATED', { iteration: currentState.iteration });
          }
        }
        
        // After stream completes or breaks
        streamPayload = null;
        
        // If the stream yielded nothing, the graph has reached the END
        if (!yielded) {
          currentState.status = 'SUCCESS'; // Or based on evaluation
          break;
        }
        
        // Determine if we hit END explicitly via currentStep (legacy fallback)
        if (currentState.currentStep === 'FINISH' || currentState.currentStep === 'FINISH_FAILED') {
          currentState.status = currentState.currentStep === 'FINISH' ? 'SUCCESS' : 'NO_SUCCESSFUL_OPTIMIZATION';
          break;
        }

      } catch (err) {
        if (err.name === 'NodeInterrupt' || err.message === 'Waiting for human approval') {
           // LangGraph paused execution. Wait for human.
           await this._waitForResume();
           // Push user's decision to graph state before resuming
           await this.graph.updateState(runConfig, { approvalStatus: currentState.approvalStatus }, 'wait_for_approval');
           streamPayload = null;
           continue;
        } else {
          currentState.errors.push(err.message);
          this.emitEvent('TOOL_FAILED', { error: err.message });
          currentState.status = 'ERROR';
          break;
        }
      }
    }

    const eventName = currentState.status === 'ERROR' ? 'AGENT_ERROR' : 'AGENT_FINISHED';
    this.emitEvent(eventName, { status: currentState.status });
    
    return currentState;
  }

  resume() {
    if (this._resumeResolve) {
      this._resumeResolve();
      this._resumeResolve = null;
      this._resumePromise = null;
    }
  }

  _waitForResume() {
    if (!this._resumePromise) {
      this._resumePromise = new Promise(resolve => {
        this._resumeResolve = resolve;
      });
    }
    return this._resumePromise;
  }

  emitEvent(type, payload = {}) {
    this.emit('event', {
      type,
      timestamp: new Date().toISOString(),
      ...payload
    });
  }
}

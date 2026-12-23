import React, { useReducer, useEffect } from 'react';
import { useWebSocket } from '../hooks/useWebSocket.js';
import { createAudit, cancelAudit, getAudits, submitApproval } from '../services/api.js';
import { AgentTimeline } from '../components/AgentTimeline.jsx';
import { MetricsPanel } from '../components/MetricsPanel.jsx';
import { PerformanceChart } from '../components/PerformanceChart.jsx';
import { CodeDiff } from '../components/CodeDiff.jsx';
import { AuditControls } from '../components/AuditControls.jsx';
import { ApprovalPanel } from '../components/ApprovalPanel.jsx';

const initialState = {
  taskId: null,
  status: 'IDLE',
  iteration: 0,
  currentStep: '',
  timeline: [],
  baselineMetrics: null,
  currentMetrics: null,
  astFindings: [],
  optimizationCandidates: [],
  patch: null,
  testResults: null,
  benchmarkResults: null,
  evaluation: null,
  approvalStatus: 'NOT_REQUIRED',
  errors: []
};

function dashboardReducer(state, action) {
  switch (action.type) {
    case 'START_AUDIT':
      return { ...initialState, taskId: action.taskId, status: 'RUNNING' };
    
    case 'WS_EVENT':
      const event = action.payload;
      
      const newState = { ...state };
      if (event.iteration) newState.iteration = event.iteration;
      if (event.attempt) newState.currentAttempt = event.attempt;
      
      switch (event.type) {
        case 'STATE_SYNC':
          // Reconstruct entire UI state from the backed getAudit structure
          newState.status = event.state.status || newState.status;
          newState.iteration = event.state.iteration;
          newState.currentStep = event.state.currentStep;
          newState.baselineMetrics = event.state.baselineMetrics && Object.keys(event.state.baselineMetrics).length ? event.state.baselineMetrics : null;
          newState.currentMetrics = event.state.currentMetrics && Object.keys(event.state.currentMetrics).length ? event.state.currentMetrics : null;
          newState.astFindings = event.state.astFindings || [];
          newState.optimizationCandidates = event.state.optimizationCandidates || [];
          newState.patch = event.state.patch;
          newState.testResults = event.state.testResults;
          newState.benchmarkResults = event.state.benchmarkResults;
          newState.evaluation = event.state.evaluation;
          
          // The backend auditService getAudit doesn't return approvalStatus directly, but we can infer or pass it.
          // Wait, we can modify getAudit to return approvalStatus.
          if (event.state.approvalStatus) {
            newState.approvalStatus = event.state.approvalStatus;
          }

          // Reconstruct timeline from executionHistory if it exists
          const timelineSource = event.state.executionHistory || event.state.history || [];
          if (timelineSource.length > 0) {
            newState.timeline = timelineSource.map(h => ({
              step: h.step,
              status: h.status || 'SUCCESS',
              attempt: h.attempt || newState.currentAttempt || 1,
              timestamp: h.timestamp || new Date().toISOString()
            }));
          }
          break;
        case 'AGENT_STARTED':
          newState.status = 'RUNNING';
          newState.timeline = [...newState.timeline, { step: 'AGENT_STARTED', status: 'SUCCESS', attempt: newState.currentAttempt || 1, timestamp: event.timestamp }];
          break;
        case 'TOOL_STARTED':
          newState.currentStep = event.tool;
          newState.timeline = [...newState.timeline, { step: event.tool, status: 'RUNNING', attempt: newState.currentAttempt || 1, timestamp: event.timestamp }];
          break;
        case 'TOOL_COMPLETED': {
          let toolStatus = 'SUCCESS';
          if (event.tool === 'benchmark' && event.state?.benchmarkResults?.success === false) {
             toolStatus = 'FAILED';
          }
          newState.timeline = [...newState.timeline, { step: event.tool, status: toolStatus, attempt: newState.currentAttempt || 1, timestamp: event.timestamp, duration: event.duration }];
          break;
        }
        case 'APPROVAL_REQUIRED':
          newState.approvalStatus = 'PENDING';
          newState.timeline = [...newState.timeline, { step: 'WAITING_FOR_APPROVAL', status: 'PENDING', attempt: newState.currentAttempt || 1, timestamp: event.timestamp }];
          break;
        case 'APPROVAL_DECISION':
          newState.approvalStatus = event.decision;
          newState.timeline = [...newState.timeline, { step: 'APPROVAL', status: event.decision, attempt: newState.currentAttempt || 1, timestamp: event.timestamp || new Date().toISOString() }];
          break;
        case 'AGENT_FINISHED':
        case 'AGENT_ERROR':
          newState.status = event.status;
          break;
      }
      return newState;

    case 'CANCEL_AUDIT':
      return { ...state, status: 'CANCELLED' };
    
    default:
      return state;
  }
}

export default function Dashboard() {
  const [state, dispatch] = useReducer(dashboardReducer, initialState);
  const { connected, events, subscribe } = useWebSocket();

  // Process incoming WS events
  useEffect(() => {
    if (events.length > 0) {
      const lastEvent = events[events.length - 1];
      if (lastEvent.type === 'AGENT_EVENT' && lastEvent.taskId === state.taskId) {
        dispatch({ type: 'WS_EVENT', payload: lastEvent.event });
      }
    }
  }, [events, state.taskId]);

  const handleStart = async (config) => {
    try {
      const res = await createAudit(config);
      dispatch({ type: 'START_AUDIT', taskId: res.taskId });
      // Subscribe immediately; connection should be established by hook
      subscribe(res.taskId);
    } catch (err) {
      console.error('Failed to start audit:', err);
      alert(err.message);
    }
  };

  const handleCancel = async () => {
    if (state.taskId) {
      try {
        await cancelAudit(state.taskId);
        dispatch({ type: 'CANCEL_AUDIT' });
      } catch (err) {
        console.error('Failed to cancel:', err);
      }
    }
  };

  const handleApproval = async (decision) => {
    if (state.taskId) {
      try {
        await submitApproval(state.taskId, decision);
      } catch (err) {
        console.error('Approval failed:', err);
        alert(err.message);
      }
    }
  };

  const isRunning = state.status === 'RUNNING';

  return (
    <div style={styles.dashboard}>
      <header style={styles.header}>
        <h1 style={styles.title}>PerfEngine-Agent</h1>
        <p style={styles.subtitle}>Autonomous React Performance Engineer</p>
        <div style={{ ...styles.wsStatus, color: connected ? '#4caf50' : '#f44336' }}>
          {connected ? '● Connected' : '○ Disconnected'}
        </div>
      </header>

      <AuditControls 
        onStart={handleStart} 
        onCancel={handleCancel} 
        running={isRunning}
        status={state.status}
        evaluation={state.evaluation}
        benchmarkResults={state.benchmarkResults}
      />

      <div style={styles.grid}>
        <div style={styles.column}>
          <AgentTimeline history={state.timeline} />
          
          {state.astFindings.length > 0 && (
            <div style={styles.panel}>
              <h3 style={styles.panelHeader}>FINDINGS</h3>
              <ul style={styles.list}>
                {state.astFindings.map((f, i) => (
                  <li key={i} style={styles.listItem}>
                    <strong>{f.type}</strong> - {f.description} <br/>
                    <small>{f.file}:{f.line}</small>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        
        <div style={styles.column}>
          <MetricsPanel baseline={state.baselineMetrics} current={state.currentMetrics} />
          
          <PerformanceChart baseline={state.baselineMetrics} current={state.currentMetrics} />
          
          <ApprovalPanel 
            candidate={state.optimizationCandidates[state.optimizationCandidates.length - 1]} 
            approvalStatus={state.approvalStatus}
            onApprove={() => handleApproval('APPROVE')}
            onReject={() => handleApproval('REJECT')}
          />
          
          <CodeDiff patch={state.patch} />

          {state.evaluation && (
            <div style={styles.panel}>
              <h3 style={styles.panelHeader}>EVALUATION</h3>
              <p>Tests Passed: {state.evaluation.testsPassed ? '✅' : '❌'}</p>
              <p>Decision: <strong style={{ color: state.evaluation.decision === 'KEEP' ? '#4caf50' : '#f44336' }}>{state.evaluation.decision}</strong></p>
              <p>Reason: {state.evaluation.reasoning}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  dashboard: { maxWidth: '1200px', margin: '0 auto', padding: '20px', fontFamily: 'Inter, system-ui, sans-serif', color: '#e0e0e0' },
  header: { marginBottom: '24px', borderBottom: '1px solid #333', paddingBottom: '16px', position: 'relative' },
  title: { margin: 0, fontSize: '24px', color: '#fff' },
  subtitle: { margin: '4px 0 0 0', color: '#888', fontSize: '14px' },
  wsStatus: { position: 'absolute', right: 0, top: '10px', fontSize: '12px', fontWeight: 'bold' },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '24px' },
  column: { display: 'flex', flexDirection: 'column', gap: '16px' },
  panel: { border: '1px solid #333', padding: '16px', borderRadius: '4px', backgroundColor: '#1e1e1e' },
  panelHeader: { margin: '0 0 12px 0', fontSize: '14px', color: '#888', letterSpacing: '1px' },
  list: { listStyle: 'none', margin: 0, padding: 0 },
  listItem: { padding: '8px 0', borderBottom: '1px solid #2a2a2a', fontSize: '13px', color: '#ccc' }
};

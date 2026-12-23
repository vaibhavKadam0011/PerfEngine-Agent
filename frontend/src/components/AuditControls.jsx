import React, { useState } from 'react';

export function AuditControls({ onStart, onCancel, running, status, evaluation, benchmarkResults }) {
  const [projectPath, setProjectPath] = useState('');
  const [goal, setGoal] = useState('Improve React application performance');
  const [showRaw, setShowRaw] = useState(false);

  const handleStart = () => {
    if (projectPath.trim()) {
      onStart({ projectPath, goal });
    }
  };

  let resultDisplay = null;
  if (!running && evaluation) {
    resultDisplay = (
      <span style={{ marginLeft: '16px', paddingLeft: '16px', borderLeft: '1px solid #444' }}>
        Result: <strong style={{ color: evaluation.decision === 'KEEP' ? '#4caf50' : '#f44336' }}>{evaluation.decision}</strong>
      </span>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.inputs}>
        <input 
          type="text" 
          value={projectPath} 
          onChange={e => setProjectPath(e.target.value)}
          placeholder="Target Project Path"
          style={styles.input}
          disabled={running}
        />
        <input 
          type="text" 
          value={goal} 
          onChange={e => setGoal(e.target.value)}
          placeholder="Goal"
          style={styles.input}
          disabled={running}
        />
      </div>
      <div style={styles.buttons}>
        <button 
          onClick={handleStart} 
          disabled={running} 
          style={{ ...styles.btn, ...styles.btnPrimary, opacity: running ? 0.5 : 1 }}
        >
          Start Audit
        </button>
        <button 
          onClick={onCancel} 
          disabled={!running} 
          style={{ ...styles.btn, ...styles.btnDanger, opacity: !running ? 0.5 : 1 }}
        >
          Cancel
        </button>
        {benchmarkResults && !running && (
          <button
            onClick={() => setShowRaw(!showRaw)}
            style={{ ...styles.btn, backgroundColor: '#555', color: '#fff' }}
          >
            {showRaw ? 'Hide Raw Telemetry' : 'View Raw Telemetry'}
          </button>
        )}
        <span style={styles.statusLabel}>
          Agent: <strong style={{ color: running ? '#4ec9b0' : '#dcdcaa' }}>{status || 'IDLE'}</strong>
          {resultDisplay}
        </span>
      </div>
      {showRaw && benchmarkResults && (
        <div style={{ marginTop: '16px', padding: '16px', backgroundColor: '#111', border: '1px solid #333', borderRadius: '4px', overflow: 'auto', maxHeight: '400px' }}>
          <h4 style={{ margin: '0 0 8px 0', color: '#888' }}>RAW TELEMETRY (JSON)</h4>
          <pre style={{ margin: 0, fontSize: '12px', color: '#a6e22e' }}>
            {JSON.stringify(benchmarkResults, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { border: '1px solid #333', padding: '16px', borderRadius: '4px', marginBottom: '16px', backgroundColor: '#1e1e1e' },
  inputs: { display: 'flex', gap: '16px', marginBottom: '16px' },
  input: { flex: 1, padding: '8px', backgroundColor: '#2d2d2d', border: '1px solid #444', color: '#fff', borderRadius: '4px' },
  buttons: { display: 'flex', gap: '16px', alignItems: 'center' },
  btn: { padding: '8px 16px', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' },
  btnPrimary: { backgroundColor: '#007acc', color: '#fff' },
  btnDanger: { backgroundColor: '#f44336', color: '#fff' },
  statusLabel: { color: '#ccc', marginLeft: 'auto' }
};

import React from 'react';

export function AgentTimeline({ history }) {
  if (!history || history.length === 0) {
    return <div style={styles.empty}>No agent events yet...</div>;
  }

  // Group by attempt
  const grouped = history.reduce((acc, evt) => {
    const attempt = evt.attempt || 1;
    if (!acc[attempt]) acc[attempt] = [];
    acc[attempt].push(evt);
    return acc;
  }, {});

  return (
    <div style={styles.container}>
      <h3 style={styles.header}>AGENT TIMELINE</h3>
      {Object.keys(grouped).map(attempt => (
        <div key={attempt} style={{ marginBottom: '16px' }}>
          <h4 style={styles.attemptHeader}>Attempt {attempt}</h4>
          <ul style={styles.list}>
            {grouped[attempt].map((evt, idx) => (
              <li key={idx} style={styles.item}>
                <span style={styles.time}>{new Date(evt.timestamp).toLocaleTimeString()}</span>
                <span style={styles.step}>{evt.step || evt.tool || evt.name}</span>
                <span style={styles.status}>{evt.status || evt.summary}</span>
                {evt.duration && <span style={styles.duration}>{evt.duration}ms</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

const styles = {
  container: { border: '1px solid #333', padding: '16px', borderRadius: '4px', marginBottom: '16px', backgroundColor: '#1e1e1e' },
  header: { margin: '0 0 16px 0', fontSize: '14px', color: '#888', letterSpacing: '1px' },
  attemptHeader: { margin: '0 0 8px 0', fontSize: '13px', color: '#ccc', borderBottom: '1px solid #444', paddingBottom: '4px' },
  list: { listStyle: 'none', padding: 0, margin: 0 },
  item: { display: 'flex', gap: '16px', padding: '8px 0', borderBottom: '1px solid #2a2a2a' },
  time: { color: '#888', minWidth: '80px' },
  step: { color: '#569cd6', fontWeight: 'bold', minWidth: '120px' },
  status: { color: '#4ec9b0', flex: 1 },
  duration: { color: '#ce9178' },
  empty: { color: '#888', fontStyle: 'italic' }
};

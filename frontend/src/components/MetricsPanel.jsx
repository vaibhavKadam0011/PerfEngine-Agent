import React from 'react';

export function MetricsPanel({ baseline, current }) {
  const hasData = baseline && Object.keys(baseline).length > 0;
  
  if (!hasData) {
    return <div style={styles.container}>No metrics available.</div>;
  }

  const getMetric = (source, key) => {
    return source && source.median && source.median[key] !== null && source.median[key] !== undefined 
      ? Math.round(source.median[key]) 
      : '--';
  };

  const getChange = (b, c) => {
    if (b === '--' || c === '--' || b === 0) return '--';
    const pct = ((c - b) / b) * 100;
    const sign = pct > 0 ? '+' : '';
    return `${sign}${pct.toFixed(1)}%`;
  };

  const rows = [
    { label: 'Load', key: 'loadTime', unit: 'ms' },
    { label: 'FCP', key: 'fcp', unit: 'ms' },
    { label: 'LCP', key: 'lcp', unit: 'ms' },
    { label: 'JS Execution', key: 'scriptDuration', unit: 'ms' },
    { label: 'Task Duration', key: 'taskDuration', unit: 'ms' }
  ];

  if (current && current.success === false) {
    return (
      <div style={styles.container}>
        <h3 style={styles.header}>REAL METRICS</h3>
        <div style={{ color: '#f87171', marginBottom: '8px' }}>Benchmark failed</div>
        <div style={{ color: '#ccc', fontSize: '13px' }}>Reason:<br/>{current.error || 'Unknown error'}</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <h3 style={styles.header}>
        REAL METRICS (Median of 5 runs)
      </h3>
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.th}>Metric</th>
            <th style={styles.th}>Baseline</th>
            <th style={styles.th}>Current</th>
            <th style={styles.th}>Change %</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => {
            const b = getMetric(baseline, r.key);
            const c = getMetric(current, r.key);
            const change = getChange(b, c);
            const changeColor = change.startsWith('-') ? '#4ade80' : change.startsWith('+') ? '#f87171' : '#ccc';
            
            return (
              <tr key={r.key}>
                <td style={styles.td}>{r.label}</td>
                <td style={styles.td}>{b}{b !== '--' ? r.unit : ''}</td>
                <td style={styles.td}>{c}{c !== '--' ? r.unit : ''}</td>
                <td style={{...styles.td, color: changeColor }}>{change}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const styles = {
  container: { border: '1px solid #333', padding: '16px', borderRadius: '4px', marginBottom: '16px', backgroundColor: '#1e1e1e' },
  header: { margin: '0 0 16px 0', fontSize: '14px', color: '#888', letterSpacing: '1px' },
  table: { width: '100%', textAlign: 'left', borderCollapse: 'collapse', color: '#ccc' },
  th: { padding: '8px', borderBottom: '1px solid #444', color: '#888', fontWeight: 'normal' },
  td: { padding: '8px', borderBottom: '1px solid #2a2a2a' }
};

import React from 'react';

export function CodeDiff({ patch }) {
  if (!patch || !patch.patchContent) {
    return null;
  }

  return (
    <div style={styles.container}>
      <h3 style={styles.header}>CODE DIFF</h3>
      <div style={styles.meta}>
        <span>File: {patch.file}</span>
        <span style={{ marginLeft: '16px' }}>Status: {patch.status || 'APPLIED'}</span>
      </div>
      <pre style={styles.diffBlock}>
        <code>{patch.patchContent}</code>
      </pre>
    </div>
  );
}

const styles = {
  container: { border: '1px solid #333', padding: '16px', borderRadius: '4px', marginBottom: '16px', backgroundColor: '#1e1e1e' },
  header: { margin: '0 0 16px 0', fontSize: '14px', color: '#888', letterSpacing: '1px' },
  meta: { color: '#ccc', marginBottom: '8px', fontSize: '13px' },
  diffBlock: { backgroundColor: '#0d1117', color: '#c9d1d9', padding: '12px', borderRadius: '4px', overflowX: 'auto', fontSize: '12px', lineHeight: '1.4' }
};

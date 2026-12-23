import React, { useState } from 'react';

export function ApprovalPanel({ candidate, approvalStatus, onApprove, onReject }) {
  if (!candidate) return null;

  const isPending = approvalStatus === 'PENDING';
  const isApproved = approvalStatus === 'APPROVED';
  const isRejected = approvalStatus === 'REJECTED';

  return (
    <div style={styles.container}>
      <h3 style={styles.header}>OPTIMIZATION APPROVAL</h3>
      {approvalStatus !== 'NOT_REQUIRED' && (
        <p style={{ ...styles.disclaimer, color: isPending ? '#dcdcaa' : (isApproved ? '#4caf50' : '#f44336') }}>
          Status: {approvalStatus}
        </p>
      )}
      
      <div style={styles.content}>
        <div style={styles.row}><strong>Strategy:</strong> {candidate.recommendation?.strategy}</div>
        <div style={styles.row}><strong>Risk Level:</strong> {candidate.risk?.level || 'UNKNOWN'}</div>
        <div style={styles.row}><strong>Files Affected:</strong> {candidate.changeScope?.files?.join(', ') || 'None'}</div>
        <div style={styles.row}><strong>Expected Impact:</strong> {candidate.hypothesis?.expectedImpact || 'N/A'}</div>
      </div>
      
      {approvalStatus !== 'NOT_REQUIRED' && (
        <div style={styles.buttons}>
          <button 
            onClick={onApprove} 
            style={{ ...styles.btn, ...styles.btnApprove, cursor: isPending ? 'pointer' : 'not-allowed', opacity: isPending ? 1 : 0.5 }} 
            disabled={!isPending}
          >
            Approve
          </button>
          <button 
            onClick={onReject} 
            style={{ ...styles.btn, ...styles.btnReject, cursor: isPending ? 'pointer' : 'not-allowed', opacity: isPending ? 1 : 0.5 }} 
            disabled={!isPending}
          >
            Reject
          </button>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { border: '1px solid #333', padding: '16px', borderRadius: '4px', marginBottom: '16px', backgroundColor: '#1e1e1e' },
  header: { margin: '0 0 8px 0', fontSize: '14px', color: '#888', letterSpacing: '1px' },
  disclaimer: { margin: '0 0 16px 0', fontSize: '12px', color: '#dcdcaa', fontStyle: 'italic' },
  content: { color: '#ccc', marginBottom: '16px', fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '8px' },
  buttons: { display: 'flex', gap: '16px' },
  btn: { padding: '8px 16px', border: 'none', borderRadius: '4px', cursor: 'not-allowed', opacity: 0.5 },
  btnApprove: { backgroundColor: '#4caf50', color: '#fff' },
  btnReject: { backgroundColor: '#f44336', color: '#fff' }
};

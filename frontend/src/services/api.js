const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

export async function getHealth() {
  const res = await fetch(`${API_BASE_URL}/api/health`);
  if (!res.ok) throw new Error('Network response was not ok');
  return res.json();
}

export async function createAudit(config) {
  const res = await fetch(`${API_BASE_URL}/api/audits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config)
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || 'Failed to create audit');
  }
  return res.json();
}

export async function getAudit(taskId) {
  const res = await fetch(`${API_BASE_URL}/api/audits/${taskId}`);
  if (!res.ok) throw new Error('Audit not found');
  return res.json();
}

export async function getAudits() {
  const res = await fetch(`${API_BASE_URL}/api/audits`);
  if (!res.ok) throw new Error('Failed to fetch audits');
  return res.json();
}

export async function cancelAudit(taskId) {
  const res = await fetch(`${API_BASE_URL}/api/audits/${taskId}/cancel`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error('Failed to cancel audit');
  return res.json();
}

export async function submitApproval(taskId, decision) {
  const res = await fetch(`${API_BASE_URL}/api/audits/${taskId}/approval`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decision })
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || 'Failed to submit approval');
  }
  return res.json();
}

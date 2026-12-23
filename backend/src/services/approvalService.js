export function evaluateRisk(candidate) {
  // Policy for determining approval requirement
  if (!candidate || !candidate.changeScope || !candidate.changeScope.files) {
    return 'HIGH'; // Unknown scope = high risk
  }

  const filesCount = candidate.changeScope.files.length;
  const isDependenciesChanged = candidate.changeScope.files.some(f => f.includes('package.json') || f.includes('vite.config'));
  
  if (isDependenciesChanged) {
    return 'HIGH';
  }

  if (filesCount > 2) {
    return 'MEDIUM';
  }

  // Very isolated changes
  return 'LOW';
}

export function requiresApproval(riskLevel) {
  // Configurable policy. For MVP: LOW passes automatically. MEDIUM/HIGH require human approval.
  return riskLevel === 'MEDIUM' || riskLevel === 'HIGH';
}

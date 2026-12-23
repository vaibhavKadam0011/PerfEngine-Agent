// Conditional logic for routing the graph

import { evaluateRisk, requiresApproval } from '../../services/approvalService.js';

export function routeAfterOptimize(state) {
  if (state.errors && state.errors.length > (state._previousErrorCount || 0)) {
    return 'REFLECT';
  }
  
  const candidate = state.optimizationCandidates[state.optimizationCandidates.length - 1];
  if (!candidate) {
    return 'REFLECT';
  }
  
  const risk = evaluateRisk(candidate);
  
  if (requiresApproval(risk)) {
    return 'WAIT_FOR_APPROVAL';
  }
  return 'PATCH';
}

export function routeAfterApproval(state) {
  console.log('routeAfterApproval evaluated with state.approvalStatus:', state.approvalStatus);
  if (state.approvalStatus === 'APPROVE' || state.approvalStatus === 'APPROVED') {
    return 'PATCH';
  } else if (state.approvalStatus === 'REJECT' || state.approvalStatus === 'REJECTED') {
    // If rejected, reflect and replan immediately
    return 'REFLECT';
  }
  return 'WAIT_FOR_APPROVAL';
}

export function routeAfterEvaluate(state) {
  const evaluation = state.evaluation;
  if (!evaluation) return 'REVERT';

  if (evaluation.decision === 'KEEP') {
    return 'FINISH';
  }
  return 'REVERT';
}

export function routeAfterReflect(state) {
  if ((state.currentAttempt || 1) >= state.maxAttempts) {
    return 'FINISH_FAILED';
  }
  return 'REPLAN';
}

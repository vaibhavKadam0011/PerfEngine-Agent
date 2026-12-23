import { StateGraph, END, NodeInterrupt } from '@langchain/langgraph';
import { GraphState } from './graphState.js';
import {
  routeAfterOptimize,
  routeAfterApproval,
  routeAfterEvaluate,
  routeAfterReflect
} from './edges.js';
import {
  profileNode,
  analyzeNode,
  optimizeNode,
  patchNode,
  testNode,
  benchmarkNode,
  evaluateNode,
  revertNode,
  reflectNode,
  replanNode
} from './nodes.js';

export function createAgentGraph(checkpointer) {
  const graph = new StateGraph(GraphState)
    .addNode('profile', profileNode)
    .addNode('analyze', analyzeNode)
    .addNode('optimize', optimizeNode)
    .addNode('apply_patch', patchNode)
    .addNode('test', testNode)
    .addNode('benchmark', benchmarkNode)
    .addNode('evaluate', evaluateNode)
    .addNode('revert', revertNode)
    .addNode('reflect', reflectNode)
    .addNode('replan', replanNode)

    // A simple pass-through node for waiting
    .addNode('wait_for_approval', (state) => {
      // If we are pending, pause the graph cleanly
      if (state.approvalStatus !== 'APPROVE' && state.approvalStatus !== 'REJECT') {
        throw new NodeInterrupt('Waiting for human approval');
      }
      return { currentStep: 'WAITING_FOR_APPROVAL' };
    })

    // Edges
    .addEdge('profile', 'analyze')
    .addEdge('analyze', 'optimize')
    
    .addConditionalEdges('optimize', routeAfterOptimize, {
      WAIT_FOR_APPROVAL: 'wait_for_approval',
      PATCH: 'apply_patch',
      REFLECT: 'reflect'
    })
    
    .addConditionalEdges('wait_for_approval', routeAfterApproval, {
      PATCH: 'apply_patch',
      REFLECT: 'reflect',
      WAIT_FOR_APPROVAL: 'wait_for_approval'
    })

    .addEdge('apply_patch', 'test')
    .addEdge('test', 'benchmark')
    .addEdge('benchmark', 'evaluate')

    .addConditionalEdges('evaluate', routeAfterEvaluate, {
      FINISH: END,
      REVERT: 'revert'
    })

    .addEdge('revert', 'reflect')
    
    .addConditionalEdges('reflect', routeAfterReflect, {
      FINISH_FAILED: END,
      REPLAN: 'replan'
    })

    .addEdge('replan', 'optimize')
    
    .setEntryPoint('profile');

  return graph.compile({ checkpointer });
}

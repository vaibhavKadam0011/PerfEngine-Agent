import { WebSocketServer } from 'ws';

let wss = null;

// Map of taskId -> Set of WebSocket clients
const subscriptions = new Map();

export function setupWebSocket(server) {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    console.log('WebSocket client connected');

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        
        if (data.type === 'SUBSCRIBE' && data.taskId) {
          const { taskId } = data;
          
          if (!subscriptions.has(taskId)) {
            subscriptions.set(taskId, new Set());
          }
          subscriptions.get(taskId).add(ws);
          
          ws.send(JSON.stringify({ type: 'SUBSCRIBED', taskId }));
          console.log(`Client subscribed to ${taskId}`);

          // Send current state to ensure frontend doesn't miss fast-occurring events
          import('../services/auditService.js').then(mod => {
            const auditState = mod.getAudit(taskId);
            if (auditState) {
              ws.send(JSON.stringify({ type: 'AGENT_EVENT', taskId, event: { type: 'STATE_SYNC', state: auditState } }));
            }
          });
        }
      } catch (err) {
        console.error('Invalid WS message:', err);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
      // Remove from all subscriptions
      for (const [taskId, clients] of subscriptions.entries()) {
        clients.delete(ws);
        if (clients.size === 0) {
          subscriptions.delete(taskId);
        }
      }
    });
  });

  return wss;
}

export function broadcast(taskId, eventPayload) {
  const clients = subscriptions.get(taskId);
  if (clients && clients.size > 0) {
    const payload = JSON.stringify(eventPayload);
    for (const client of clients) {
      if (client.readyState === 1) { // OPEN
        client.send(payload);
      }
    }
  }
}

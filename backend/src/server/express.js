import express from 'express';
import cors from 'cors';
import path from 'path';
import { createAudit, startAudit, getAudit, getAudits, cancelAudit } from '../services/auditService.js';
import { validateWorkspacePath } from '../services/patchService.js'; // to ensure path safety

export function createExpressApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'perfengine-agent' });
  });

  app.post('/api/audits', (req, res) => {
    try {
      const { projectPath, goal } = req.body;
      if (!projectPath) {
        return res.status(400).json({ error: 'projectPath is required' });
      }

      // Basic safety checks
      const resolvedPath = path.resolve(projectPath);
      const invalidPaths = ['backend', 'profiler', 'analyzer', 'frontend'];
      if (invalidPaths.some(p => resolvedPath.endsWith(p))) {
        return res.status(400).json({ error: `Cannot audit internal workspace path: ${projectPath}` });
      }

      const audit = createAudit({ projectPath, goal });
      startAudit(audit.taskId); // Start async
      
      res.status(201).json(audit);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/audits', (req, res) => {
    res.json(getAudits());
  });

  app.get('/api/audits/:taskId', (req, res) => {
    const audit = getAudit(req.params.taskId);
    if (!audit) {
      return res.status(404).json({ error: 'Audit not found' });
    }
    res.json(audit);
  });

  app.post('/api/audits/:taskId/cancel', (req, res) => {
    try {
      const result = cancelAudit(req.params.taskId);
      res.json(result);
    } catch (err) {
      if (err.message === 'Audit not found') return res.status(404).json({ error: err.message });
      res.status(500).json({ error: err.message });
    }
  });

  // Prompt 10: HITL Approval API
  app.post('/api/audits/:taskId/approval', (req, res) => {
    try {
      const { decision } = req.body;
      if (decision !== 'APPROVE' && decision !== 'REJECT') {
        return res.status(400).json({ error: 'Decision must be APPROVE or REJECT' });
      }

      const audit = getAudit(req.params.taskId);
      if (!audit) return res.status(404).json({ error: 'Audit not found' });
      
      // We will let the auditService handle the state mutation safely
      import('../services/auditService.js').then(mod => {
        try {
          const result = mod.handleApproval(req.params.taskId, decision);
          res.json(result);
        } catch (e) {
          res.status(400).json({ error: e.message });
        }
      });
      
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return app;
}

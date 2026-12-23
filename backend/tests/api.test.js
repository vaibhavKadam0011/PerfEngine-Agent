import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createExpressApp } from '../src/server/express.js';
import * as auditService from '../src/services/auditService.js';

describe('Express API Endpoints', () => {
  const app = createExpressApp();

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('POST /api/audits validates projectPath', async () => {
    const res = await request(app)
      .post('/api/audits')
      .send({ goal: 'test' });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('projectPath is required');
  });

  it('POST /api/audits prevents internal paths', async () => {
    const res = await request(app)
      .post('/api/audits')
      .send({ projectPath: '/some/path/backend', goal: 'test' });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Cannot audit internal workspace path');
  });

  it('GET /api/audits/:taskId returns 404 for missing', async () => {
    const res = await request(app).get('/api/audits/non-existent');
    expect(res.status).toBe(404);
  });
});

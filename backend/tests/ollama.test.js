import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getOllamaConfig, checkOllama, generate } from '../src/llm/ollama.js';

// Mock global fetch
const originalFetch = global.fetch;

describe('Ollama Client', () => {
  beforeEach(() => {
    vi.stubEnv('OLLAMA_BASE_URL', 'http://test:11434');
    vi.stubEnv('OLLAMA_MODEL', 'test-model');
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.unstubAllEnvs();
  });

  it('reads config from env', () => {
    const config = getOllamaConfig();
    expect(config.baseUrl).toBe('http://test:11434');
    expect(config.model).toBe('test-model');
  });

  it('checkOllama returns available on success', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true });
    const result = await checkOllama();
    expect(result.available).toBe(true);
    expect(result.baseUrl).toBe('http://test:11434');
  });

  it('checkOllama handles failure', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Connection refused'));
    const result = await checkOllama();
    expect(result.available).toBe(false);
    expect(result.error).toBe('Connection refused');
  });

  it('generate calls API correctly', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ response: '{"status": "ok"}' })
    });

    const result = await generate('test prompt');
    expect(result.error).toBeNull();
    expect(result.response).toBe('{"status": "ok"}');
    
    expect(global.fetch).toHaveBeenCalledWith('http://test:11434/api/generate', expect.objectContaining({
      method: 'POST'
    }));
  });
});

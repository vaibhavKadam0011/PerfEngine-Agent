export const getOllamaConfig = () => ({
  baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  model: process.env.OLLAMA_MODEL || 'qwen2.5-coder'
});

export async function checkOllama() {
  const { baseUrl } = getOllamaConfig();
  try {
    const response = await fetch(`${baseUrl}/api/version`);
    if (response.ok) {
      return { available: true, baseUrl };
    }
    return { available: false, error: `HTTP status: ${response.status}` };
  } catch (error) {
    return { available: false, error: error.message };
  }
}

export async function generate(prompt, options = {}) {
  // If GROQ_API_KEY is provided, use Groq instead of Ollama
  if (process.env.GROQ_API_KEY) {
    const maxRetries = 3;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
          },
          body: JSON.stringify({
            model: process.env.GROQ_MODEL || 'qwen/qwen3.8-27b',
            messages: [
              { role: 'system', content: options.system || '' },
              { role: 'user', content: prompt }
            ],
            temperature: options.temperature || 0.2,
            response_format: options.format === 'json' ? { type: 'json_object' } : undefined
          })
        });

        if (response.status === 429) {
          // Rate limited — wait and retry
          const retryAfter = Math.max(15, (attempt + 1) * 15); // 15s, 30s, 45s
          console.warn(`[Groq] Rate limited (429). Waiting ${retryAfter}s before retry ${attempt + 1}/${maxRetries}...`);
          await new Promise(r => setTimeout(r, retryAfter * 1000));
          continue;
        }

        if (!response.ok) {
          const errorText = await response.text();
          console.error(`Groq API error: ${response.status} ${response.statusText} - ${errorText}`);
          throw new Error(`Groq API error: ${response.status} ${response.statusText} - ${errorText}`);
        }

        const data = await response.json();
        return { response: data.choices[0].message.content, error: null };
      } catch (error) {
        if (attempt === maxRetries - 1) {
          return { response: null, error: error.message };
        }
      }
    }
    return { response: null, error: 'Groq API failed after all retries' };
  }

  const { baseUrl, model } = getOllamaConfig();
  
  try {
    const response = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: options.model || model,
        prompt: prompt,
        system: options.system || '',
        stream: false,
        format: options.format === 'json' ? 'json' : undefined,
        options: {
          temperature: options.temperature || 0.2
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return { response: data.response, error: null };
  } catch (error) {
    return { response: null, error: error.message };
  }
}

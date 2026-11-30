// Optional LLM connector. Works with any OpenAI-compatible chat API
// (OpenAI, Sarvam, Groq, OpenRouter, a local model...). Disabled when LLM_API_KEY is not set.

const BASE = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
const MODEL = process.env.LLM_MODEL || 'gpt-4o-mini';

const enabled = () => Boolean(process.env.LLM_API_KEY);

async function chat(system, user, { json = false } = {}) {
  if (!enabled()) throw new Error('LLM key not set');
  const res = await fetch(BASE + '/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.LLM_API_KEY },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.2,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      ...(json && process.env.LLM_JSON_MODE !== 'false' ? { response_format: { type: 'json_object' } } : {})
    }),
    signal: AbortSignal.timeout(25000)
  });
  if (!res.ok) throw new Error('LLM HTTP ' + res.status + ': ' + (await res.text()).slice(0, 200));
  const data = await res.json();
  const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!content) throw new Error('LLM returned no content');
  return content;
}

async function chatJSON(system, user) {
  const text = await chat(system, user, { json: true });
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('LLM did not return JSON');
  return JSON.parse(text.slice(start, end + 1));
}

module.exports = { enabled, chat, chatJSON, MODEL };

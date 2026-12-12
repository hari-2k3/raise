// Optional LLM connector. Works with any OpenAI-compatible chat API
// (OpenAI, Sarvam, Groq, OpenRouter, a local model...). Disabled when LLM_API_KEY is not set.

// With no LLM_API_KEY, Sarvam's own model is used through the same SARVAM_API_KEY that runs the voice
// (OpenAI-compatible endpoint, Bearer auth accepted). LLM_* variables still override everything.
const useSarvam = () => !process.env.LLM_API_KEY && Boolean(process.env.SARVAM_API_KEY);
const KEY = () => process.env.LLM_API_KEY || process.env.SARVAM_API_KEY || '';
const BASE = (process.env.LLM_BASE_URL || (useSarvam() ? 'https://api.sarvam.ai/v1' : 'https://api.openai.com/v1')).replace(/\/$/, '');
const MODEL = process.env.LLM_MODEL || (useSarvam() ? 'sarvam-105b' : 'gpt-4o-mini');
const TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS) || 12000; // a slow answer falls back to the rule engine

const enabled = () => Boolean(KEY());
const isSarvam = () => /sarvam\.ai/.test(BASE) || /^sarvam/.test(MODEL);

async function chat(system, user, { json = false } = {}) {
  if (!enabled()) throw new Error('LLM key not set');
  const res = await fetch(BASE + '/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY() },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.2,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      // Sarvam's sarvam-105b "thinks" by default and the thinking uses up the token budget, leaving an empty
      // answer. Our replies are short, so switch thinking off (faster too) and give the answer room.
      ...(isSarvam() ? { reasoning_effort: null, max_tokens: 1500 } : {}),
      ...(json && !isSarvam() && process.env.LLM_JSON_MODE !== 'false' ? { response_format: { type: 'json_object' } } : {})
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  if (!res.ok) throw new Error('LLM HTTP ' + res.status + ': ' + (await res.text()).slice(0, 200));
  const data = await res.json();
  const msg = data && data.choices && data.choices[0] && data.choices[0].message;
  const content = msg && msg.content;
  if (!content) throw new Error('LLM returned no content' + (data && data.choices && data.choices[0] ? ' (finish: ' + data.choices[0].finish_reason + ')' : ''));
  return String(content).replace(/<think>[\s\S]*?<\/think>/g, '').trim(); // reasoning models may show their thinking
}

async function chatJSON(system, user) {
  const text = await chat(system, user, { json: true });
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('LLM did not return JSON');
  return JSON.parse(text.slice(start, end + 1));
}

module.exports = { enabled, chat, chatJSON, MODEL };

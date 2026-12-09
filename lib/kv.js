// Tiny Upstash Redis client (REST, zero dependencies). Vercel's Upstash integration sets
// KV_REST_API_URL and KV_REST_API_TOKEN. Without them everything runs from memory/files as before.

const enabled = () => Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);

async function cmd(args) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(process.env.KV_REST_API_URL, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.KV_REST_API_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: ctl.signal
    });
    const j = await r.json();
    if (!r.ok || j.error) throw new Error(j.error || 'KV HTTP ' + r.status);
    return j.result;
  } finally { clearTimeout(timer); }
}

const get = key => cmd(['GET', key]);
const set = (key, value, ttlSeconds) => (ttlSeconds ? cmd(['SET', key, value, 'EX', String(ttlSeconds)]) : cmd(['SET', key, value]));
const del = key => cmd(['DEL', key]);

module.exports = { enabled, get, set, del };

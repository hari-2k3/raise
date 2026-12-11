// Real SMS through Fast2SMS "Quick SMS" (route=q): no DLT sender ID / template needed, about Rs 5 per SMS.
// Docs: https://www.fast2sms.com/quick-sms-without-dlt
// Set FAST2SMS_API_KEY to turn it on. Without it, messages only go to the demo outbox.
// For production, register DLT (sender ID + template) and switch to Fast2SMS's DLT route.

const ENDPOINT = 'https://www.fast2sms.com/dev/bulkV2';

const enabled = () => Boolean(process.env.FAST2SMS_API_KEY);

async function send(phone10, text) {
  if (!enabled()) return { ok: false, skipped: 'FAST2SMS_API_KEY not set' };
  if (!/^[6-9]\d{9}$/.test(String(phone10))) return { ok: false, error: 'not a valid Indian mobile number' };
  const url = ENDPOINT + '?' + new URLSearchParams({ route: 'q', message: text, numbers: String(phone10) });
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 10000);
  try {
    const r = await fetch(url, { headers: { authorization: process.env.FAST2SMS_API_KEY }, signal: ctl.signal });
    const j = await r.json().catch(() => ({}));
    const masked = 'xxxxxx' + String(phone10).slice(-4);
    if (r.ok && j.return === true) { console.log('[sms] sent to', masked, j.request_id); return { ok: true, requestId: j.request_id }; }
    const error = (Array.isArray(j.message) ? j.message.join(' ') : j.message) || ('HTTP ' + r.status);
    console.error('[sms] failed for', masked, '-', error);
    return { ok: false, error };
  } catch (err) {
    console.error('[sms] error -', err.name === 'AbortError' ? 'timed out' : err.message);
    return { ok: false, error: err.name === 'AbortError' ? 'timed out' : err.message };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { enabled, send };

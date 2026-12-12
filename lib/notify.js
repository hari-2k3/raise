// Messages to citizens about their complaint (the "is it fixed?" question).
// Every message lands in the demo outbox. A real SMS goes out only when the number is trustworthy:
// the complaint came from a real phone call (caller ID), or FAST2SMS_ALLOW_SIM=1 while testing.
// That way, typing a stranger's number into the demo can never text them.

const I18N = require('../public/i18n.js');
const store = require('./store');
const sms = require('./sms');

function baseUrl() {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '');
  if (process.env.VERCEL_URL) return 'https://' + process.env.VERCEL_URL;
  return 'http://localhost:' + (process.env.PORT || 3000);
}

async function askIfFixed(c) {
  if (!c || !c.fixToken) return null;
  if (!c.phone) return null; // the citizen deleted their account: nobody to ask
  const link = baseUrl() + '/fix?t=' + c.fixToken;
  // SMS always in English. The real URL is left out of the SMS text until the DLT link whitelisting is approved;
  // the demo inbox swaps (LINK) for the clickable link, kept in m.link.
  const text = 'Dear Citizen, the ' + I18N.dept(store.deptOf(c), 'en') + ' has reported that your complaint (' + c.id + ') has been resolved.\nKindly confirm whether the issue has been resolved: (LINK)\nAlternatively, you may call Raise to confirm.\n- Raise';
  const m = store.addMessage({ phone: c.phone, channel: 'sms', text, link, kind: 'fix' });
  const realOk = sms.enabled() && (c.liveCall || process.env.FAST2SMS_ALLOW_SIM === '1');
  if (!realOk) { store.setMessageStatus(m.id, 'demo'); return m; }
  // Awaited (not fire-and-forget): on serverless hosts work left running after the response can be frozen.
  const r = await sms.send(m.phone, text).catch(err => ({ ok: false, error: err.message }));
  store.setMessageStatus(m.id, r.ok ? 'sent' : 'failed', r.error || '');
  return m;
}

module.exports = { askIfFixed, baseUrl };

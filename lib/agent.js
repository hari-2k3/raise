// API tools for a hosted phone agent (Sarvam Voice Agents / Samvaad on a real number).
// The agent talks to the caller; these endpoints do the work and return a short line for the agent to say.
// The caller's number comes from the platform ("User Identifier"), so it is a real, trusted number.
// Optional protection: set RAISE_AGENT_KEY and send it from the agent tool as header "x-raise-key".

const I18N = require('../public/i18n.js');
const store = require('./store');
const call = require('./call');
const { analyze } = require('./analyze');
const { localName } = require('./geo');

const LANG_WORDS = { ta: ['ta', 'tamil', 'தமிழ்'], en: ['en', 'english'], hi: ['hi', 'hindi', 'हिंदी', 'हिन्दी'], bn: ['bn', 'bengali', 'bangla', 'বাংলা'] };
function langOf(x) {
  const v = String(x || '').trim().toLowerCase();
  for (const [k, words] of Object.entries(LANG_WORDS)) if (words.some(w => v.startsWith(w))) return k;
  return 'ta';
}
const authorized = req => !process.env.RAISE_AGENT_KEY || req.headers['x-raise-key'] === process.env.RAISE_AGENT_KEY;
// Accept the caller number under the names agent platforms use.
const normalize = b => Object.assign({}, b, { phone: b.phone || b.user_identifier || b.user_phone_number || b.caller || '' });
const phoneOk = p => store.normPhone(p).replace(/\D/g, '').length >= 10;

// File a complaint from what the caller said (their own words, any language).
async function file(body) {
  body = normalize(body);
  const phone = String(body.phone || '');
  const lang = langOf(body.language);
  if (!phoneOk(phone)) return { ok: false, say: 'Caller number missing.' };
  const landmark = String(body.landmark || body.nearby_landmark || body.road || '').slice(0, 120);
  const text = [body.problem, body.area, landmark && ('near ' + landmark)].filter(Boolean).join(' ').slice(0, 2000);
  const result = await analyze({ text, lang, city: 'chennai' });
  if (result.noSpeech || result.notUnderstood) return { ok: false, need: 'problem', say: call.P.retry[lang] };
  if (result.needsLocation) return { ok: false, need: 'area', say: I18N.t('askLocation', lang) };
  const verified = store.isVerified(phone);
  const created = result.issues.slice(0, 3).map(issue => {
    const clean = {
      category: I18N.CATEGORIES[issue.category] ? issue.category : 'other',
      area: String(issue.area || 'Unknown area').slice(0, 80),
      ward: Number.isFinite(issue.ward) ? issue.ward : null,
      urgency: ['high', 'medium', 'low'].includes(issue.urgency) ? issue.urgency : 'medium',
      summary: String(issue.summary || '').slice(0, 200)
    };
    clean.department = issue.department || clean.category;
    if (issue.roadOwner) clean.roadOwner = issue.roadOwner;
    if (landmark) clean.landmark = landmark;
    const fileMs = Number(body.call_seconds) > 0 ? Number(body.call_seconds) * 1000 : null;
    return store.addComplaint({ phone, lang, city: result.city || 'chennai', issue: clean, transcript: text, confidence: result.confidence,
      source: 'call', engine: result.engine, verified, fileMs, liveCall: true });
  });
  const say = [];
  for (const out of created) {
    const c = out.complaint;
    say.push(I18N.t('filed', lang, { dept: I18N.dept(c.department || c.category, lang), id: I18N.spellId(c.id) }));
    if (out.duplicateOf) say.push(I18N.t('duplicate', lang));
  }
  const ids = created.map(o => o.complaint.id);
  if (!verified) {
    call.sendVerifyLink({ from: phone, lang, live: true }, ids);
    say.push(call.P.kyc[lang]);
  } else {
    call.sendFiledSms({ from: phone, lang, live: true }, ids, [...new Set(created.map(o => I18N.dept(o.complaint.department || o.complaint.category, 'en')))].join(', '));
  }
  return {
    ok: true,
    complaint_ids: created.map(o => o.complaint.id).join(', '),
    department: created.map(o => I18N.dept(o.complaint.department || o.complaint.category, lang)).join(', '),
    area: created.map(o => localName(o.complaint.area, lang)).join(', '),
    say: say.join(' ')
  };
}

// Is there a complaint an official marked as fixed, waiting for this caller's yes/no?
function pending(body) {
  body = normalize(body);
  const lang = langOf(body.language);
  const c = store.awaitingFor(String(body.phone || ''))[0];
  if (!c) return { has_pending: false };
  return {
    has_pending: true,
    complaint_id: c.id,
    say: I18N.t('fixAsk', lang, { id: I18N.spellId(c.id), dept: I18N.dept(store.deptOf(c), lang), cat: I18N.cat(c.category, lang), area: localName(c.area, lang) })
  };
}

function fixAnswer(body) {
  body = normalize(body);
  const lang = langOf(body.language);
  const phone = String(body.phone || '');
  const mine = store.byPhone(phone);
  const c = mine.find(x => x.id === String(body.complaint_id || '').toUpperCase().replace(/\s/g, '')) || store.awaitingFor(phone)[0];
  if (!c) return { ok: false, say: I18N.t('fixLinkGone', lang) };
  const raw = body.fixed != null ? body.fixed : body.answer; // agent platforms name this field differently
  const ans = typeof raw === 'boolean' ? (raw ? 'yes' : 'no') : I18N.yesNo(raw);
  if (!ans) return { ok: false, say: call.P.yesNoAgain[lang] };
  const out = store.answerFix(c.id, ans === 'yes');
  if (!out) return { ok: false, say: I18N.t('fixLinkGone', lang) };
  return { ok: true, status: out.status, say: I18N.t(ans === 'yes' ? 'fixThanksYes' : 'fixThanksNo', lang) };
}

// "What happened to my complaint?" - latest three, newest first.
function status(body) {
  body = normalize(body);
  const lang = langOf(body.language);
  store.tick();
  const mine = store.byPhone(String(body.phone || '')).slice(0, 3);
  if (!mine.length) return { count: 0, say: '' };
  return {
    count: mine.length,
    say: mine.map(c => `${I18N.spellId(c.id)}: ${I18N.cat(c.category, lang)}, ${localName(c.area, lang)} - ${I18N.status(c.status, lang)}.`).join(' ')
  };
}

module.exports = { authorized, file, pending, fixAnswer, status, langOf };

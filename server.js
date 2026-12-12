// Raise - voice-first civic complaints for India.
// Zero-dependency Node.js server: static pages + JSON API.
// Starts without any keys (demo mode). Add keys in .env to switch on Sarvam AI voice and an LLM.

const http = require('http');
const fs = require('fs');
const path = require('path');

// Load .env if present (so `node server.js` picks up keys too). Missing .env is fine.
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]] && !/^your-.*-here$/.test(m[2])) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch (_) { /* no .env: demo mode */ }
const store = require('./lib/store');
const { analyze } = require('./lib/analyze');
const brief = require('./lib/brief');
const sarvam = require('./lib/sarvam');
const llm = require('./lib/llm');
const I18N = require('./public/i18n.js');
const { CITIES } = require('./lib/geo');
const call = require('./lib/call');
const notify = require('./lib/notify');
const admin = require('./lib/admin');
const agent = require('./lib/agent');
const crypto = require('crypto');

const PORT = parseInt(process.env.PORT || '3000', 10);
const PUBLIC = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

store.load();

function send(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function readBody(req, limit = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(new Error('Body too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJson(req, limit = 1024 * 1024) {
  const buf = await readBody(req, limit);
  if (!buf.length) return {};
  return JSON.parse(buf.toString('utf8'));
}

// Only live districts are served; anything else falls back to Chennai (the other districts open later).
const validCity = c => (CITIES[c] && CITIES[c].live ? c : 'chennai');
const validLang = l => (I18N.LANGS[l] ? l : 'en');

const routes = {
  'GET /api/config': async () => ({
    stt: sarvam.enabled() ? 'sarvam' : 'browser',
    tts: sarvam.enabled() ? 'sarvam' : 'browser',
    llm: llm.enabled() ? llm.MODEL : null,
    keys: { SARVAM_API_KEY: sarvam.enabled() ? 'set' : 'not set', LLM_API_KEY: llm.enabled() ? 'set' : 'not set' },
    cities: Object.fromEntries(Object.entries(CITIES).map(([k, v]) => [k, { live: Boolean(v.live), langs: v.langs, helpline: v.helpline, name: v.name, local: v.local, defaultLang: v.defaultLang, areas: v.areas.map(a => ({ name: a.name, ward: a.ward, local: a.local })) }]))
  }),

  // Raw audio in the body (audio/webm etc). Needs SARVAM_API_KEY; the browser falls back to built-in speech recognition otherwise.
  'POST /api/transcribe': async (req, res, url) => {
    if (!sarvam.enabled()) return [503, { error: 'SARVAM_API_KEY not set', fallback: 'browser' }];
    const audio = await readBody(req);
    if (audio.length < 1000) return { transcript: '', language: null };
    const city = CITIES[validCity(url.searchParams.get('city'))];
    // Sarvam takes at most 50 key terms: the busiest places come first in the list, each in English + the district's language.
    const keyterms = city.areas.flatMap(a => [a.name, (a.local || {})[city.defaultLang]].filter(Boolean)).slice(0, 50);
    const out = await sarvam.speechToText(audio, req.headers['content-type'], validLang(url.searchParams.get('lang')), keyterms, url.searchParams.get('translate') === '1');
    return out;
  },

  'POST /api/tts': async req => {
    if (!sarvam.enabled()) return [503, { error: 'SARVAM_API_KEY not set', fallback: 'browser' }];
    const { text, lang, pace, speech } = await readJson(req);
    const SARVAM_TTS = ['hi-IN', 'bn-IN', 'ta-IN', 'te-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'gu-IN', 'pa-IN', 'od-IN', 'en-IN'];
    const speechCode = speech === 'or-IN' ? 'od-IN' : (SARVAM_TTS.includes(speech) ? speech : null);
    if (!text) return [400, { error: 'text required' }];
    const p = Math.min(1.5, Math.max(0.5, Number(pace) || 1));
    const audios = await sarvam.textToSpeech(String(text).slice(0, 3000), validLang(lang), p, speechCode);
    return { audios };
  },

  'POST /api/analyze': async req => {
    const { text, lang, city, previous } = await readJson(req);
    return analyze({ text, lang: validLang(lang), city: validCity(city), previous: previous || null });
  },

  // Approximate location (citizen taps "Use my location"): rounded to ~100 m, turned into area + road name.
  'POST /api/locate': async req => {
    const { lat, lng, accuracy, city } = await readJson(req);
    return require('./lib/locate').locate({ lat, lng, accuracy, city: validCity(city) });
  },
  'POST /api/complaints': async req => {
    const { phone, lang: rawLang, city: rawCity, transcript, issues, confidence, engine, photo: photoData, fileMs, location: rawLoc } = await readJson(req, 8 * 1024 * 1024);
    const lang = validLang(rawLang);
    const city = validCity(rawCity);
    if (!Array.isArray(issues) || issues.length === 0) return [400, { error: 'issues required' }];
    const photo = photoData ? store.savePhoto('P' + Date.now(), photoData) : null;
    const created = issues.slice(0, 5).map(issue => {
      const clean = {
        category: I18N.CATEGORIES[issue.category] ? issue.category : 'other',
        area: String(issue.area || 'Unknown area').slice(0, 80),
        ward: Number.isFinite(issue.ward) ? issue.ward : null,
        urgency: ['high', 'medium', 'low'].includes(issue.urgency) ? issue.urgency : 'medium',
        summary: String(issue.summary || '').slice(0, 200)
      };
      clean.department = clean.category;
      // Shared location: fills a missing area, keeps a rounded position, and its road name helps find the road owner.
      const loc = rawLoc && Number.isFinite(Number(rawLoc.lat)) ? { lat: Number(rawLoc.lat), lng: Number(rawLoc.lng), accuracy: Number(rawLoc.accuracy) || null, road: rawLoc.road ? String(rawLoc.road).slice(0, 80) : null, place: rawLoc.place ? String(rawLoc.place).slice(0, 80) : null } : null;
      if (loc) {
        const { round } = require('./lib/locate');
        loc.lat = round(loc.lat); loc.lng = round(loc.lng);
        if ((!issue.area || clean.area === 'Unknown area') && rawLoc.area) clean.area = String(rawLoc.area).slice(0, 80);
        clean.location = loc;
      }
      const owner = require('./lib/roads').roadOwner({ text: transcript, road: loc && loc.road, area: clean.area, city });
      if (clean.category === 'roads' && owner) { clean.department = owner.dept; clean.roadOwner = owner; }
      const { complaint, duplicateOf } = store.addComplaint({
        phone: String(phone || 'guest').slice(0, 20), lang, city, issue: clean,
        transcript: String(transcript || '').slice(0, 2000), confidence, source: 'app', engine, photo,
        fileMs: Number(fileMs) > 0 && Number(fileMs) < 3600000 ? Number(fileMs) : null
      });
      return { id: complaint.id, category: complaint.category, department: I18N.dept(complaint.department || complaint.category, lang), duplicateOf };
    });
    const parts = [];
    for (const c of created) {
      parts.push(I18N.t('filed', lang, { dept: c.department, id: I18N.spellId(c.id) }));
      if (c.duplicateOf) parts.push(I18N.t('duplicate', lang));
    }
    return { created, message: parts.join(' '), displayMessage: parts.join(' ').replace(/R A, ([\d ]+)/g, (_, d) => 'RA-' + d.replace(/ /g, '')) };
  },

  'GET /api/complaints': async (req, res, url) => {
    const phone = url.searchParams.get('phone');
    if (!phone) return [400, { error: 'phone required' }];
    store.tick();
    return { complaints: store.byPhone(phone).map(c => Object.assign({}, c, { fixToken: undefined })) };
  },

  // The citizen answers "is it really fixed?" from their complaint list in the app.
  'POST /api/complaints/answer': async req => {
    const { id, phone, fixed } = await readJson(req);
    const c = store.byPhone(String(phone || '')).find(x => x.id === String(id || ''));
    if (!c) return [404, { error: 'not found' }];
    const out = store.answerFix(c.id, Boolean(fixed));
    if (!out) return [409, { error: 'not waiting for an answer' }];
    return { ok: true, status: out.status, message: I18N.t(fixed ? 'fixThanksYes' : 'fixThanksNo', c.lang) };
  },

  // Pilot question after filing: "is this the first civic complaint you have ever filed?"
  'POST /api/complaints/firsttime': async req => {
    const { ids, phone, firstTime } = await readJson(req);
    return { updated: store.setFirstTime(ids, String(phone || ''), Boolean(firstTime)) };
  },

  // The link in the "is it fixed?" SMS. The token is the only key: no sign-in needed, works on any phone browser.
  'GET /api/fix': async (req, res, url) => {
    store.tick();
    const c = store.complaintForFixToken(url.searchParams.get('t'));
    if (!c) return [404, { error: 'expired' }];
    return { id: c.id, lang: c.lang, area: c.area, category: c.category, summary: c.summary, dept: store.deptOf(c) };
  },
  'POST /api/fix': async req => {
    const { t, fixed } = await readJson(req);
    const c = store.complaintForFixToken(t);
    if (!c) return [404, { error: 'expired' }];
    const out = store.answerFix(c.id, Boolean(fixed));
    return { ok: true, status: out.status, message: I18N.t(fixed ? 'fixThanksYes' : 'fixThanksNo', c.lang) };
  },

  'GET /api/pilot': async (req, res, url) => store.pilot(validCity(url.searchParams.get('city'))),

  // Add a photo later (e.g. after a phone-call complaint, log in with the same number and add it).
  'POST /api/complaints/photo': async req => {
    const { id, phone, photo } = await readJson(req, 8 * 1024 * 1024);
    const c = store.attachPhoto(String(id || ''), String(phone || ''), photo);
    if (c && c.locked) return [403, { error: 'Photos can only be added while filing, or for an appeal after saying it is not fixed.' }];
    if (!c) return [400, { error: 'Could not attach photo' }];
    return { complaint: c };
  },

  // DEMO sign-in. Real Aadhaar OTP / DigiLocker needs a licensed partner (UIDAI AUA/KUA, DigiLocker partner API).
  // Demo values: Aadhaar "test", OTP "60". The Aadhaar number is never stored.
  'POST /api/login/otp': async req => {
    const { aadhaar, mobile } = await readJson(req);
    if (mobile != null && aadhaar == null) {
      const m = store.normPhone(mobile);
      if (!/^\d{10}$/.test(m)) return [400, { error: 'Enter a 10-digit mobile number' }];
      return { sent: true, to: 'XXXXXX' + m.slice(-4), demoOtp: '000000' };
    }
    const a = String(aadhaar || '').replace(/\s/g, '').toLowerCase();
    if (a !== 'test' && !/^\d{12}$/.test(a)) return [400, { error: 'Invalid Aadhaar number' }];
    return { sent: true, to: 'XXXXXX0060' };
  },
  'POST /api/login': async req => {
    const { method, aadhaar, otp, mobile, name } = await readJson(req);
    let user = null;
    // Demo: any 10-digit mobile + OTP 000000. (Production: a real SMS OTP from the SMS provider.)
    if (method === 'mobile') {
      const m = store.normPhone(mobile);
      if (!/^\d{10}$/.test(m)) return [400, { error: 'Enter a 10-digit mobile number' }];
      if (String(otp || '').trim() !== '000000') return [401, { error: 'Wrong OTP' }];
      const nm = String(name || '').replace(/[<>]/g, '').trim().slice(0, 40) || 'Citizen';
      user = { id: m, phone: m, name: nm, via: 'Mobile OTP (demo)' };
      const upgraded = store.registerCitizen({ phone: m, name: nm, via: user.via });
      return { user, upgraded };
    }
    if (method === 'digilocker') user = { id: 'citizen-demo', name: 'Demo Citizen', via: 'DigiLocker (demo)' };
    else {
      const a = String(aadhaar || '').replace(/\s/g, '').toLowerCase();
      if (a === 'test' && ['000000', '60'].includes(String(otp || '').trim())) user = { id: 'citizen-demo', name: 'Demo Citizen', via: 'Aadhaar OTP (demo)' };
    }
    if (!user) return [401, { error: 'Wrong Aadhaar number or OTP' }];
    // With a mobile number, this person becomes a KYC-verified citizen: their phone-call complaints are linked and prioritized.
    // (With real Aadhaar OTP the mobile comes from the Aadhaar record itself, so nobody can claim someone else's number.)
    const m = store.normPhone(mobile);
    let upgraded = 0;
    if (/^\d{10}$/.test(m)) {
      user = Object.assign(user, { id: m, phone: m });
      upgraded = store.registerCitizen({ phone: m, name: user.name, via: user.via });
    }
    return { user, upgraded };
  },

  // The link sent by SMS / WhatsApp carries a token that pre-fills the caller's number on the sign-in page.
  'GET /api/verify/token': async (req, res, url) => {
    const phone = store.phoneForToken(url.searchParams.get('t'));
    return phone ? { phone } : [404, { error: 'Link expired' }];
  },

  // DEMO ONLY: shows the messages "sent" to a number (real SMS / WhatsApp needs a provider such as Twilio).
  'GET /api/outbox': async (req, res, url) => {
    const phone = url.searchParams.get('phone');
    if (!phone) return [400, { error: 'phone required' }];
    return { messages: store.messagesFor(phone), smsLive: require('./lib/sms').enabled() };
  },

  // DEMO official sign-in: user "test", password "12345".
  'POST /api/official/login': async req => {
    const { user, password } = await readJson(req);
    if (String(user || '').trim().toLowerCase() === 'test' && String(password || '') === '12345') return { official: { name: 'District Collector (demo)' } };
    return [401, { error: 'Wrong user ID or password' }];
  },

  // In-browser "Call Raise" demo: same call flow as the phone line, but returns JSON.
  'POST /api/call/sim': async req => {
    const { callId, digits, speech, end, from, to } = await readJson(req);
    const id = String(callId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
    if (!id) return [400, { error: 'callId required' }];
    if (end) { call.endSession(id); await call.persist(id); return { ok: true }; }
    await call.hydrate(id);
    const session = call.getSession(id, String(from || '+91 98765 43210').slice(0, 20), String(to || '').slice(0, 20));
    const out = await call.step(session, { digits, speech });
    if (out.hangup) call.endSession(id);
    await call.persist(id);
    return out;
  },

  'POST /api/callback': async req => {
    const { phone, lang, city, transcript } = await readJson(req);
    const cb = store.addCallback({ phone: String(phone || 'guest').slice(0, 20), lang: validLang(lang), city: validCity(city), transcript: String(transcript || '').slice(0, 500) });
    return { callback: cb, message: I18N.t('callbackDone', validLang(lang)) };
  },

  'GET /api/official/overview': async (req, res, url) => {
    const city = validCity(url.searchParams.get('city'));
    store.tick();
    const rank = c => (store.verifyState(c) === 'verified' ? 0 : 1); // unverified complaints sit below verified ones
    const complaints = store.byCity(city).sort((a, b) => rank(a) - rank(b) || b.createdAt.localeCompare(a.createdAt))
      .map(c => Object.assign({}, c, { verifyState: store.verifyState(c), overdue: store.isOverdue(c), fixToken: undefined }));
    // The ward map shows the main localities (the full list of places is only used to understand speech).
    const used = new Set(complaints.filter(c => c.status !== 'resolved').map(c => c.area));
    const areas = CITIES[city].areas.filter(a => a.ward != null || used.has(a.name)).map(a => ({ name: a.name, ward: a.ward }));
    return { city, stats: brief.stats(city), clusters: brief.clusters(city), complaints, callbacks: store.callbacksByCity(city), areas,
      pilot: store.pilot(city), departments: Object.keys(I18N.DEPARTMENTS).map(k => ({ key: k, name: I18N.dept(k, 'en') })), sla: store.SLA_HOURS };
  },

  'GET /api/official/brief': async (req, res, url) => {
    return brief.buildBrief(validCity(url.searchParams.get('city')), validLang(url.searchParams.get('lang')));
  },

  'POST /api/official/ask': async req => {
    const { question, city, lang } = await readJson(req);
    if (!question) return [400, { error: 'question required' }];
    return brief.answerQuestion(validCity(city), String(question).slice(0, 500), validLang(lang));
  },

  'POST /api/official/status': async req => {
    const { id, status, note } = await readJson(req);
    if (!['received', 'in_progress', 'resolved'].includes(status)) return [400, { error: 'bad status' }];
    const c = store.updateStatus(id, status, String(note || '').slice(0, 200));
    if (!c) return [404, { error: 'not found' }];
    if (c.status === 'awaiting_citizen' && status === 'resolved') await notify.askIfFixed(c); // "is it really fixed?"
    return { complaint: Object.assign({}, c, { fixToken: undefined }) };
  },

  // Wrong department? Hand it over in one tap: same complaint number, clock keeps running from the first call.
  'POST /api/official/forward': async req => {
    const { id, to, note } = await readJson(req);
    const c = store.forward(String(id || ''), String(to || ''), String(note || '').slice(0, 200));
    if (!c) return [400, { error: 'Could not forward' }];
    return { complaint: Object.assign({}, c, { fixToken: undefined }) };
  },

  'POST /api/official/callback-done': async req => {
    const { id } = await readJson(req);
    return { callback: store.markCallbackDone(id) };
  },

  // ---- private admin area (/Private-Area): owner only, password from ADMIN_PASSWORD ----
  'POST /api/admin/login': async (req, res) => {
    const { user, password } = await readJson(req);
    const r = admin.login(user, password, admin.ipOf(req));
    if (!r.ok) return [401, { error: r.error }];
    res.setHeader('Set-Cookie', r.cookie);
    return { ok: true };
  },
  'POST /api/admin/logout': async (req, res) => { res.setHeader('Set-Cookie', admin.logoutCookie); return { ok: true }; },
  'GET /api/admin/overview': async req => {
    if (!admin.isAdmin(req)) return [401, { error: 'Sign in first', setup: admin.enabled() }];
    store.tick();
    const cities = {};
    for (const k of Object.keys(CITIES)) cities[k] = { name: CITIES[k].name, live: Boolean(CITIES[k].live), stats: brief.stats(k), pilot: store.pilot(k) };
    const env = k => Boolean(process.env[k]);
    return {
      services: {
        voice: env('SARVAM_API_KEY') ? 'Sarvam AI' : 'Browser voice (SARVAM_API_KEY not set)',
        understanding: llm.enabled() ? 'LLM ' + llm.MODEL : 'Rule engine (LLM_API_KEY not set)',
        sms: env('FAST2SMS_API_KEY') ? 'Fast2SMS connected' : 'Demo only (FAST2SMS_API_KEY not set)',
        smsTestMode: process.env.FAST2SMS_ALLOW_SIM === '1',
        storage: env('KV_REST_API_URL') ? 'Upstash Redis' : 'Local file (resets on serverless)',
        phoneLine: store.lastAgentCall() ? 'Sarvam phone agent · last call ' + store.lastAgentCall() : 'Sarvam phone agent: waiting for the first call',
        agentKey: env('RAISE_AGENT_KEY')
      },
      cities,
      messages: store.recentMessages(50)
    };
  },
  // Private area: send one real test SMS to a number the admin types, and show Fast2SMS's exact answer.
  // Citizen: delete my account. (Demo: the phone stored in the app identifies the user; production would ask for an OTP first.)
  'POST /api/account/delete': async req => {
    const { phone, confirm } = await readJson(req);
    if (confirm !== 'DELETE') return [400, { error: 'confirmation missing' }];
    const r = store.deleteAccount(phone);
    if (!r.ok) return [400, { error: 'phone missing' }];
    return r;
  },
  'POST /api/admin/test-sms': async req => {
    if (!admin.isAdmin(req)) return [401, { error: 'not signed in' }];
    const { phone } = await readJson(req);
    const p = String(phone || '').replace(/\D/g, '').slice(-10);
    const smsLib = require('./lib/sms');
    if (!smsLib.enabled()) return { ok: false, error: 'FAST2SMS_API_KEY is not set on the server' };
    const r = await smsLib.send(p, 'Raise test SMS: if you can read this, SMS is working. ' + new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }));
    return r;
  },
  'POST /api/admin/reset': async req => {
    if (!admin.isAdmin(req)) return [401, { error: 'Sign in first' }];
    store.reset();
    return { ok: true };
  },

  // ---- API tools for a hosted phone agent (Sarvam Voice Agents on a real number) ----
  'POST /api/agent/file': async req => { if (!agent.authorized(req)) return [401, { error: 'bad key' }]; return agent.file(await readJson(req)); },
  'POST /api/agent/pending': async req => { if (!agent.authorized(req)) return [401, { error: 'bad key' }]; return agent.pending(await readJson(req)); },
  'POST /api/agent/fix-answer': async req => { if (!agent.authorized(req)) return [401, { error: 'bad key' }]; return agent.fixAnswer(await readJson(req)); },
  'POST /api/agent/status': async req => { if (!agent.authorized(req)) return [401, { error: 'bad key' }]; return agent.status(await readJson(req)); },

  'GET /api/health': async () => ({ ok: true })
};

async function servePhoto(res, pathname) {
  const file = path.basename(pathname);
  const data = await store.getPhoto(file);
  if (!data) { res.writeHead(404); return res.end('Not found'); }
  const ext = path.extname(file);
  res.writeHead(200, { 'Content-Type': ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg', 'Cache-Control': 'max-age=86400' });
  res.end(data);
}

function serveStatic(req, res, pathname) {
  let file = pathname === '/' ? '/index.html' : pathname === '/official' ? '/official.html' : pathname === '/call' ? '/call.html' : pathname === '/fix' ? '/fix.html' : /^\/private-area\/?$/i.test(pathname) ? '/private.html' : pathname;
  const full = path.normalize(path.join(PUBLIC, file));
  if (!full.startsWith(PUBLIC)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(full, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not found');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
    res.end(data);
  });
}


// Real phone line (Twilio-style webhook). Point your number's "A call comes in" webhook at POST /api/call/twilio.
async function handleTwilio(req, res, url) {
  const raw = (await readBody(req, 256 * 1024)).toString('utf8');
  const params = Object.fromEntries(new URLSearchParams(raw));
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (token) {
    const base = (process.env.PUBLIC_URL || '').replace(/\/$/, '') || ('https://' + req.headers.host);
    const data = Object.keys(params).sort().reduce((acc, k) => acc + k + params[k], base + url.pathname);
    const expected = crypto.createHmac('sha1', token).update(data).digest('base64');
    if (expected !== req.headers['x-twilio-signature']) { res.writeHead(403); return res.end('Bad signature'); }
  }
  const sid = params.CallSid || 'unknown';
  await store.sync();
  await call.hydrate(sid);
  const session = call.getSession(sid, params.From, params.To);
  session.live = true; // a real phone call: real SMS allowed
  const out = await call.step(session, { digits: params.Digits, speech: params.SpeechResult });
  if (out.hangup) call.endSession(session.id);
  await call.persist(session.id);
  await call.drain();
  await store.flush();
  res.writeHead(200, { 'Content-Type': 'text/xml; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(call.toTwiML(out, '/api/call/twilio'));
}

// Browser permissions: only our own pages may use location, camera and microphone; everything else is off.
const SECURITY_HEADERS = {
  'Permissions-Policy': 'geolocation=(self), camera=(self), microphone=(self), payment=(), usb=(), serial=()',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN'
};
const server = http.createServer(async (req, res) => {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
  // On Vercel every request is rewritten to /api/index?__p=<original path> (see vercel.json),
  // because the function would otherwise see its own path instead of the one the browser asked for.
  const first = new URL(req.url, 'http://localhost');
  if (first.searchParams.has('__p')) {
    const orig = first.searchParams.get('__p') || '/';
    first.searchParams.delete('__p');
    req.url = (orig.startsWith('/') ? orig : '/' + orig) + first.search;
  }
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && url.pathname === '/api/call/twilio') {
    try { return await handleTwilio(req, res, url); } catch (err) { console.error('[call]', err.message); res.writeHead(500); return res.end('error'); }
  }
  // The phone agent's tools may be set up with their own names as the path (e.g. /check_pending).
  const AGENT_ALIASES = { check_pending: 'pending', answer_fix: 'fix-answer', file_complaint: 'file', complaint_status: 'status' };
  const last = url.pathname.replace(/\/+$/, '').split('/').pop();
  if (req.method === 'POST' && AGENT_ALIASES[last]) url.pathname = '/api/agent/' + AGENT_ALIASES[last];
  if (url.pathname.startsWith('/api/agent/')) console.log('[agent]', url.pathname);
  const handler = routes[req.method + ' ' + url.pathname];
  if (handler) {
    try {
      // Shared storage: load the latest data first, and save it before the reply goes out.
      await store.sync();
      const realEnd = res.end.bind(res);
      res.end = (...a) => { call.drain().then(() => store.flush()).then(() => realEnd(...a), () => realEnd(...a)); return res; };
      const out = await handler(req, res, url);
      if (Array.isArray(out)) send(res, out[0], out[1]);
      else send(res, 200, out);
    } catch (err) {
      console.error('[api]', req.method, url.pathname, err.message);
      send(res, 500, { error: err.message });
    }
    return;
  }
  if (url.pathname.startsWith('/api/')) return send(res, 404, { error: 'Unknown API route' });
  if (url.pathname.startsWith('/photos/')) return servePhoto(res, url.pathname);
  serveStatic(req, res, url.pathname);
});

if (require.main === module) server.listen(PORT, '0.0.0.0', () => {
  console.log(`Raise is running on http://localhost:${PORT}`);
  console.log(`  Citizen app:      http://localhost:${PORT}/`);
  console.log(`  Official console: http://localhost:${PORT}/official`);
  console.log(`  Voice: ${sarvam.enabled() ? 'Sarvam AI' : 'browser built-in (SARVAM_API_KEY not set)'}`);
  console.log(`  Phone line: POST /api/call/twilio  |  Browser demo: /call`);
  console.log(`  Understanding: ${llm.enabled() ? 'LLM ' + llm.MODEL : 'rule engine (LLM_API_KEY not set)'}`);
});

// Vercel serverless entry: api/index.js re-exports this handler
module.exports = (req, res) => server.emit('request', req, res);

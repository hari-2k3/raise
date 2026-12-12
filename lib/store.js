// Tiny JSON-file database. Good enough for a prototype, zero dependencies.

const fs = require('fs');
const path = require('path');
const I18N = require('../public/i18n.js');
const kv = require('./kv');
const { buildSeed } = require('./seed');

const DATA_DIR = process.env.DATA_DIR || (process.env.VERCEL ? '/tmp/raise-data' : path.join(__dirname, '..', 'data'));
const FILE = path.join(DATA_DIR, 'db.json');
const DUPLICATE_WINDOW_MS = 7 * 24 * 3600 * 1000;
const VERIFY_WINDOW_MS = 24 * 3600 * 1000; // an unverified caller has 24 hours to complete KYC
const HOUR = 3600 * 1000;
// Time limit per department, in hours, counted from the citizen's FIRST call (forwarding never resets it).
// Demo defaults; each department would set its own (e.g. GCC fills potholes in 2-3 days, TNERC power standards are in hours).
const SLA_HOURS = { water: 24, drainage: 48, roads: 72, electricity: 24, streetlight: 72, garbage: 24, pension: 168, ration: 168, other: 168 };
const MAX_LEVEL = 2;               // 0 ward officer, 1 zonal officer, 2 head of department
const NO_REPLY_CLOSE_MS = 72 * HOUR; // marked fixed, citizen never answers -> closed after 3 days
const slaMs = c => (SLA_HOURS[deptOf(c)] || SLA_HOURS[String(deptOf(c)).split('_')[0]] || SLA_HOURS.other) * HOUR;
const deptOf = c => c.department || c.category;

// Phone numbers are compared by their last 10 digits (+91 98765 43210 == 9876543210).
const normPhone = p => { const d = String(p || '').replace(/\D/g, ''); return d.length >= 10 ? d.slice(-10) : String(p || ''); };

// ---- KYC / verified citizens ----
function isVerified(phone) { return Boolean(db.citizens[normPhone(phone)]); }

// Called when someone completes sign-in (DigiLocker / Aadhaar OTP). Upgrades their waiting call complaints
// if they made it inside the 24-hour window.
function registerCitizen({ phone, name, via }) {
  const p = normPhone(phone);
  db.citizens[p] = { phone: p, name: name || 'Citizen', via: via || '', verifiedAt: new Date().toISOString() };
  let upgraded = 0;
  for (const c of db.complaints) {
    if (c.verified === false && normPhone(c.phone) === p && c.verifyBy && Date.now() <= Date.parse(c.verifyBy)) {
      c.verified = true; c.verifiedAt = new Date().toISOString();
      c.updates.push({ status: c.status, at: c.verifiedAt, message: I18N.t('verifiedUpdate', c.lang) });
      upgraded++;
    }
  }
  save();
  return upgraded;
}

// 'verified' | 'pending' (inside 24h) | 'expired' (24h passed, still unverified)
function verifyState(c) {
  if (c.verified !== false) return 'verified';
  return c.verifyBy && Date.now() <= Date.parse(c.verifyBy) ? 'pending' : 'expired';
}

// ---- messages sent to a caller (demo outbox; a real SMS/WhatsApp provider plugs in here) ----
function addMessage({ phone, channel, text, link, kind }) {
  const m = { id: 'M-' + (db.outbox.length + 1), phone: normPhone(phone), channel, kind: kind || 'kyc', text, link: link || '', at: new Date().toISOString() };
  db.outbox.push(m);
  if (db.outbox.length > 500) db.outbox.shift();
  save();
  return m;
}
function setMessageStatus(id, status, error) {
  const m = db.outbox.find(x => x.id === id);
  if (m) { m.status = status; if (error) m.error = error; save(); }
}
const lastAgentCall = () => { const c = db.complaints.filter(x => x.liveCall).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]; return c ? c.createdAt : null; };
// ---- Delete my account (DPDP Act: the right to erase personal data) ----
// Removes the citizen's identity (name, KYC record), their SMS history and photos.
// Their complaints are not thrown away (a broken road still needs fixing and the department's records stay true),
// but they are anonymised: no phone number, no own words (transcript), no photo, so nothing links them back to the person.
function deleteAccount(phone) {
  const p = normPhone(phone);
  if (!p) return { ok: false };
  const hadAccount = Boolean(db.citizens[p]);
  delete db.citizens[p];
  const before = db.outbox.length;
  db.outbox = db.outbox.filter(m => m.phone !== p);
  let complaints = 0;
  for (const c of db.complaints) {
    if (normPhone(c.phone) !== p) continue;
    complaints++;
    for (const ph of [c.photo, c.appealPhoto]) if (ph) { const f = ph.split('/').pop(); pendingPhotoDeletes.push(f); try { fs.unlinkSync(path.join(PHOTO_DIR, f)); } catch (_) {} }
    c.phone = ''; c.transcript = ''; c.photo = null; c.appealPhoto = null; c.fixToken = null; c.accountDeleted = true;
  }
  for (const [tok, v] of Object.entries(db.tokens || {})) if (v && v.phone === p) delete db.tokens[tok];
  save();
  return { ok: true, hadAccount, complaintsAnonymised: complaints, messagesDeleted: before - db.outbox.length };
}
const pendingPhotoDeletes = [];

const recentMessages = (n = 50) => db.outbox.slice(-n).reverse();
const messagesFor = phone => db.outbox.filter(m => m.phone === normPhone(phone)).slice(-10);

function makeVerifyToken(phone) {
  const t = require('crypto').randomBytes(6).toString('hex');
  db.tokens[t] = { phone: normPhone(phone), exp: Date.now() + 3 * VERIFY_WINDOW_MS };
  for (const k of Object.keys(db.tokens)) if (db.tokens[k].exp < Date.now()) delete db.tokens[k];
  save();
  return t;
}
function phoneForToken(t) { const x = db.tokens[String(t || '')]; return x && x.exp > Date.now() ? x.phone : null; }

let db = null;
let dirty = false;

// Demo: this number has already signed up (KYC done) in the app, so the /call demo can show a verified caller.
function seedDemoCitizen() {
  if (!db.citizens['9876543210']) db.citizens['9876543210'] = { phone: '9876543210', name: 'Demo Citizen', via: 'DigiLocker (demo)', verifiedAt: new Date().toISOString() };
}

function load() {
  try {
    db = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch (_) {
    db = buildSeed();
    save();
  }
  db.citizens = db.citizens || {};
  db.outbox = db.outbox || [];
  db.tokens = db.tokens || {};
  seedDemoCitizen();
  return db;
}

function save() {
  dirty = true;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, FILE);
  } catch (err) {
    console.warn('[store] could not save:', err.message); // keep running in memory
  }
}

// ---- shared storage for serverless hosts (Vercel): the database lives in Redis ----
// sync() runs before each API request, flush() before its response is sent.
const KV_KEY = 'raise:db';
async function sync() {
  if (!kv.enabled()) return;
  try {
    const raw = await kv.get(KV_KEY);
    if (raw) {
      db = JSON.parse(raw);
      db.citizens = db.citizens || {}; db.outbox = db.outbox || []; db.tokens = db.tokens || {};
      dirty = false;
    } else {
      dirty = true; // first run: the seeded database gets written by the next flush
    }
  } catch (err) { console.warn('[store] KV read failed, using local copy:', err.message); }
}
// Photos: on Vercel the local disk is per-instance and temporary, so photos also go to Redis (30 days).
const pendingPhotos = [];
const PHOTO_TTL = 30 * 24 * 3600;
async function getPhoto(file) {
  try { return fs.readFileSync(path.join(PHOTO_DIR, file)); } catch (_) {}
  if (!kv.enabled()) return null;
  try { const b64 = await kv.get('raise:photo:' + file); return b64 ? Buffer.from(b64, 'base64') : null; } catch (_) { return null; }
}

async function flush() {
  while (kv.enabled() && pendingPhotoDeletes.length) { const f = pendingPhotoDeletes.shift(); try { await kv.del('raise:photo:' + f); } catch (_) {} }
  while (pendingPhotos.length) {
    const [file, b64] = pendingPhotos.shift();
    try { await kv.set('raise:photo:' + file, b64, PHOTO_TTL); } catch (err) { console.warn('[store] photo write failed:', err.message); }
  }
  if (!kv.enabled() || !dirty) return;
  try { await kv.set(KV_KEY, JSON.stringify(db)); dirty = false; }
  catch (err) { console.warn('[store] KV write failed:', err.message); }
}

function reset() {
  db = buildSeed();
  db.citizens = {}; db.outbox = []; db.tokens = {};
  seedDemoCitizen();
  save();
  return db;
}

// Same city + category + area, still open, filed in the last 7 days -> it's the same problem.
function findDuplicate(city, category, area) {
  const since = Date.now() - DUPLICATE_WINDOW_MS;
  return db.complaints.find(c =>
    !c.duplicateOf && c.city === city && c.category === category &&
    String(c.area).toLowerCase() === String(area).toLowerCase() &&
    c.status !== 'resolved' && Date.parse(c.createdAt) >= since);
}

function addComplaint({ phone, lang, city, issue, transcript, confidence, source, engine, photo, verified, fileMs, liveCall }) {
  const id = 'RA-' + ++db.counter;
  const createdAt = new Date().toISOString();
  const root = findDuplicate(city, issue.category, issue.area);
  const isVer = verified !== false;
  if (root) {
    if (isVer) root.supporters = (root.supporters || 0) + 1;
    else root.unverifiedSupporters = (root.unverifiedSupporters || 0) + 1;
  }
  const complaint = {
    id, phone, lang, city,
    area: issue.area, ward: issue.ward, category: issue.category, department: issue.department || issue.category,
    roadOwner: issue.roadOwner || null, location: issue.location || null, landmark: issue.landmark || null,
    urgency: issue.urgency, transcript, summary: issue.summary,
    confidence: confidence || 'high', source: source || 'app', engine: engine || 'rules',
    status: 'received', duplicateOf: root ? root.id : null, supporters: 0, createdAt, photo: photo || null,
    verified: isVer, verifyBy: isVer ? null : new Date(Date.now() + VERIFY_WINDOW_MS).toISOString(),
    level: 0, forwards: 0, reopens: 0, fileMs: Number.isFinite(fileMs) && fileMs > 0 ? Math.round(fileMs) : null, liveCall: Boolean(liveCall),
    updates: [{ status: 'received', at: createdAt, message: I18N.t('update_received', lang, { id, dept: I18N.dept(issue.department || issue.category, lang), note: '' }) }]
  };
  complaint.dueAt = new Date(Date.parse(createdAt) + slaMs(complaint)).toISOString();
  db.complaints.push(complaint);
  save();
  return { complaint, duplicateOf: root ? root.id : null };
}

const findById = id => db.complaints.find(x => x.id === id);
const rootOf = c => (c && c.duplicateOf ? findById(c.duplicateOf) || c : c);
const familyOf = root => [root, ...db.complaints.filter(x => x.duplicateOf === root.id)]; // root + everyone who reported the same thing

// Push one status/update to the root complaint and to everyone who reported the same problem.
function pushUpdate(root, status, key, vars) {
  const at = new Date().toISOString();
  for (const item of familyOf(root)) {
    item.status = status;
    item.updates.push({ status, at, kind: key, message: I18N.t(key, item.lang, Object.assign({ id: item.id, dept: I18N.dept(deptOf(root), item.lang), note: '' }, vars ? vars(item) : {})) });
  }
}

// Officials set 'received' -> 'in_progress' -> 'resolved'. "Resolved" by an official is NOT the end:
// the complaint waits for the citizen to confirm the fix (see answerFix).
function updateStatus(id, status, note) {
  const c = rootOf(findById(id));
  if (!c) return null;
  if (status === 'resolved') return requestFix(c.id, note);
  pushUpdate(c, status, 'update_' + status, () => ({ note: note || '' }));
  save();
  return c;
}

function requestFix(id, note) {
  const c = rootOf(findById(id));
  if (!c || c.status === 'resolved') return c || null;
  c.fixToken = require('crypto').randomBytes(6).toString('hex');
  c.fixAskedAt = new Date().toISOString();
  pushUpdate(c, 'awaiting_citizen', 'update_awaiting_citizen', () => ({ note: note || '' }));
  save();
  return c;
}

// The citizen (or anyone who reported the same problem) answers "is it fixed?".
// yes -> closed. no -> open again, one level up, with a fresh time limit.
function answerFix(id, fixed) {
  const c = rootOf(findById(id));
  if (!c || c.status !== 'awaiting_citizen') return null;
  c.fixToken = null;
  if (fixed) {
    c.closedBy = 'citizen';
    c.closedAt = new Date().toISOString();
    pushUpdate(c, 'resolved', 'update_confirmed');
  } else {
    c.reopens = (c.reopens || 0) + 1;
    c.level = Math.min(MAX_LEVEL, (c.level || 0) + 1);
    c.dueAt = new Date(Date.now() + slaMs(c)).toISOString();
    pushUpdate(c, 'in_progress', 'update_reopened', item => ({ level: I18N.level(c.level, item.lang) }));
  }
  save();
  return c;
}

const complaintForFixToken = t => (t ? db.complaints.find(c => c.fixToken && c.fixToken === String(t)) || null : null);
// Complaints this phone number reported that are waiting for a yes/no (used by the phone line).
const awaitingFor = phone => byPhone(phone).filter(c => c.status === 'awaiting_citizen');

// Hand a complaint to the right department. Same number, history kept, and the clock keeps running from the first call.
function forward(id, toDept, note) {
  const c = rootOf(findById(id));
  if (!c || !I18N.DEPARTMENTS[toDept] || toDept === deptOf(c) || c.status === 'resolved') return null;
  c.forwardHistory = (c.forwardHistory || []).concat([{ from: deptOf(c), to: toDept, at: new Date().toISOString(), note: note || '' }]);
  c.forwards = (c.forwards || 0) + 1;
  for (const item of familyOf(c)) item.department = toDept;
  pushUpdate(c, c.status, 'update_forwarded');
  save();
  return c;
}

// Housekeeping, run whenever the dashboard or a citizen loads data (no cron needed on serverless):
//  - an open complaint past its time limit moves up one level (and again after another full time limit)
//  - a complaint marked fixed with no answer for 3 days is closed as "no reply"
function tick(now = Date.now()) {
  let changed = false;
  for (const c of db.complaints) {
    if (c.duplicateOf) continue;
    if (!c.dueAt) { c.dueAt = new Date(Date.parse(c.createdAt) + slaMs(c)).toISOString(); c.level = c.level || 0; changed = true; }
    if (c.status === 'received' || c.status === 'in_progress') {
      while (now > Date.parse(c.dueAt) && (c.level || 0) < MAX_LEVEL) {
        c.level = (c.level || 0) + 1;
        c.dueAt = new Date(Date.parse(c.dueAt) + slaMs(c)).toISOString();
        c.escalatedAt = new Date(now).toISOString();
        pushUpdate(c, c.status, 'update_escalated', item => ({ level: I18N.level(c.level, item.lang) }));
        changed = true;
      }
    } else if (c.status === 'awaiting_citizen' && c.fixAskedAt && now - Date.parse(c.fixAskedAt) > NO_REPLY_CLOSE_MS) {
      c.fixToken = null; c.closedBy = 'no_reply'; c.closedAt = new Date(now).toISOString();
      pushUpdate(c, 'resolved', 'update_noreply');
      changed = true;
    }
  }
  if (changed) save();
  return changed;
}
const isOverdue = (c, now = Date.now()) => (c.status === 'received' || c.status === 'in_progress') && !c.duplicateOf && c.dueAt && now > Date.parse(c.dueAt);

// Pilot numbers: real complaints only (the seeded demo data is left out).
function setFirstTime(ids, phone, firstTime) {
  let n = 0;
  for (const id of [].concat(ids || []).slice(0, 5)) {
    const c = findById(String(id));
    if (c && (c.phone === phone || normPhone(c.phone) === normPhone(phone))) { c.firstTime = Boolean(firstTime); n++; }
  }
  if (n) save();
  return n;
}
function pilot(city) {
  const real = db.complaints.filter(c => c.engine !== 'seed' && (!city || c.city === city));
  const times = real.map(c => c.fileMs).filter(Number.isFinite).sort((a, b) => a - b);
  const median = times.length ? times[Math.floor((times.length - 1) / 2)] : null;
  const langs = {};
  real.forEach(c => { langs[c.lang] = (langs[c.lang] || 0) + 1; });
  const roots = real.filter(c => !c.duplicateOf);
  return {
    filed: real.length,
    medianFileSec: median == null ? null : Math.round(median / 1000),
    languages: langs,
    byCall: real.filter(c => c.source === 'call').length,
    firstTime: { yes: real.filter(c => c.firstTime === true).length, no: real.filter(c => c.firstTime === false).length },
    sortedFirstTime: roots.length ? Math.round(100 * roots.filter(c => !c.forwards).length / roots.length) : null,
    confirmedFixed: roots.filter(c => c.closedBy === 'citizen').length,
    reopened: roots.filter(c => c.reopens > 0).length
  };
}

function addCallback({ phone, lang, city, transcript }) {
  db.callbackCounter = (db.callbackCounter || 0) + 1;
  const cb = { id: 'CB-' + db.callbackCounter, phone, lang, city, transcript: transcript || '', createdAt: new Date().toISOString(), done: false };
  db.callbacks.push(cb);
  save();
  return cb;
}

function markCallbackDone(id) {
  const cb = db.callbacks.find(x => x.id === id);
  if (cb) { cb.done = true; save(); }
  return cb;
}

const byPhone = phone => db.complaints.filter(c => c.phone === phone || normPhone(c.phone) === normPhone(phone) && /\d{10}/.test(normPhone(phone))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
const byCity = city => db.complaints.filter(c => c.city === city);
const callbacksByCity = city => db.callbacks.filter(c => c.city === city && !c.done);

// Save a photo (data URL from the browser) and attach it to complaints.
const PHOTO_DIR = path.join(DATA_DIR, 'photos');
function savePhoto(name, dataUrl) {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
  if (!m) return null;
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 6 * 1024 * 1024) return null;
  fs.mkdirSync(PHOTO_DIR, { recursive: true });
  const file = name.replace(/[^A-Za-z0-9-]/g, '') + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
  fs.writeFileSync(path.join(PHOTO_DIR, file), buf);
  if (kv.enabled()) pendingPhotos.push([file, m[2]]);
  return '/photos/' + file;
}
function attachPhoto(id, phone, dataUrl) {
  const c = db.complaints.find(x => x.id === id);
  if (!c || (phone && c.phone !== phone)) return null;
  // Photos are added while filing. After that, only an appeal unlocks it: the citizen said "not fixed"
  // (complaint reopened) and it is not resolved yet. The appeal photo is kept next to the original.
  if (!canAppealPhoto(c)) return { locked: true };
  const url = savePhoto(id + '-appeal', dataUrl);
  if (!url) return null;
  c.appealPhoto = url;
  c.updates.push({ status: c.status, at: new Date().toISOString(), message: I18N.t('appealPhotoAdded', c.lang) });
  save();
  return c;
}
function canAppealPhoto(c) { return Boolean(c && (c.reopens || 0) > 0 && c.status !== 'resolved' && c.status !== 'awaiting_citizen'); }

module.exports = { lastAgentCall, recentMessages, SLA_HOURS, MAX_LEVEL, deptOf, requestFix, answerFix, complaintForFixToken, awaitingFor, forward, tick, isOverdue, setFirstTime, pilot, sync, flush, normPhone, isVerified, registerCitizen, verifyState, addMessage, setMessageStatus, messagesFor, makeVerifyToken, phoneForToken, VERIFY_WINDOW_MS, PHOTO_DIR, savePhoto, getPhoto, deleteAccount, attachPhoto, canAppealPhoto, load, save, reset, addComplaint, updateStatus, addCallback, markCallbackDone, byPhone, byCity, callbacksByCity, findDuplicate };

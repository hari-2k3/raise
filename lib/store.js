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
async function flush() {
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

function addComplaint({ phone, lang, city, issue, transcript, confidence, source, engine, photo, verified }) {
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
    urgency: issue.urgency, transcript, summary: issue.summary,
    confidence: confidence || 'high', source: source || 'app', engine: engine || 'rules',
    status: 'received', duplicateOf: root ? root.id : null, supporters: 0, createdAt, photo: photo || null,
    verified: isVer, verifyBy: isVer ? null : new Date(Date.now() + VERIFY_WINDOW_MS).toISOString(),
    updates: [{ status: 'received', at: createdAt, message: I18N.t('update_received', lang, { id, dept: I18N.dept(issue.category, lang), note: '' }) }]
  };
  db.complaints.push(complaint);
  save();
  return { complaint, duplicateOf: root ? root.id : null };
}

function updateStatus(id, status, note) {
  const c = db.complaints.find(x => x.id === id);
  if (!c) return null;
  const targets = [c, ...db.complaints.filter(x => x.duplicateOf === id)]; // updating the root updates everyone who reported it
  for (const item of targets) {
    item.status = status;
    item.updates.push({
      status,
      at: new Date().toISOString(),
      message: I18N.t('update_' + status, item.lang, { id: item.id, dept: I18N.dept(item.category, item.lang), note: note || '' })
    });
  }
  save();
  return c;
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
  return '/photos/' + file;
}
function attachPhoto(id, phone, dataUrl) {
  const c = db.complaints.find(x => x.id === id);
  if (!c || (phone && c.phone !== phone)) return null;
  const url = savePhoto(id, dataUrl);
  if (!url) return null;
  c.photo = url;
  c.updates.push({ status: c.status, at: new Date().toISOString(), message: I18N.t('photoAdded', c.lang) });
  save();
  return c;
}

module.exports = { sync, flush, normPhone, isVerified, registerCitizen, verifyState, addMessage, setMessageStatus, messagesFor, makeVerifyToken, phoneForToken, VERIFY_WINDOW_MS, PHOTO_DIR, savePhoto, attachPhoto, load, save, reset, addComplaint, updateStatus, addCallback, markCallbackDone, byPhone, byCity, callbacksByCity, findDuplicate };

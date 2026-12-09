// Tiny JSON-file database. Good enough for a prototype, zero dependencies.

const fs = require('fs');
const path = require('path');
const I18N = require('../public/i18n.js');
const { buildSeed } = require('./seed');

const DATA_DIR = process.env.DATA_DIR || (process.env.VERCEL ? '/tmp/raise-data' : path.join(__dirname, '..', 'data'));
const FILE = path.join(DATA_DIR, 'db.json');
const DUPLICATE_WINDOW_MS = 7 * 24 * 3600 * 1000;

let db = null;

function load() {
  try {
    db = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch (_) {
    db = buildSeed();
    save();
  }
  return db;
}

function save() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, FILE);
  } catch (err) {
    console.warn('[store] could not save:', err.message); // keep running in memory
  }
}

function reset() {
  db = buildSeed();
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

function addComplaint({ phone, lang, city, issue, transcript, confidence, source, engine, photo }) {
  const id = 'RA-' + ++db.counter;
  const createdAt = new Date().toISOString();
  const root = findDuplicate(city, issue.category, issue.area);
  if (root) root.supporters = (root.supporters || 0) + 1;
  const complaint = {
    id, phone, lang, city,
    area: issue.area, ward: issue.ward, category: issue.category, department: issue.department || issue.category,
    urgency: issue.urgency, transcript, summary: issue.summary,
    confidence: confidence || 'high', source: source || 'app', engine: engine || 'rules',
    status: 'received', duplicateOf: root ? root.id : null, supporters: 0, createdAt, photo: photo || null,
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

const byPhone = phone => db.complaints.filter(c => c.phone === phone).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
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

module.exports = { PHOTO_DIR, savePhoto, attachPhoto, load, save, reset, addComplaint, updateStatus, addCallback, markCallbackDone, byPhone, byCity, callbacksByCity, findDuplicate };

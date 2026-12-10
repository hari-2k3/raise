// Private admin area (/Private-Area) for the project owner. Not the officials' console.
// The password lives ONLY in the ADMIN_PASSWORD environment variable (never in this public code).
// If it is not set, the admin area stays locked for everyone.
const crypto = require('crypto');

const USER = () => process.env.ADMIN_USER || 'Hari';
const PASS = () => process.env.ADMIN_PASSWORD || '';
const enabled = () => Boolean(PASS());
const COOKIE = 'raise_admin';
const SESSION_MS = 12 * 3600 * 1000;

const sign = v => crypto.createHmac('sha256', 'raise-admin:' + PASS()).update(v).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

// Slow down guessing: 5 wrong tries from one address locks it for 10 minutes.
const fails = new Map();
function locked(ip) { const f = fails.get(ip); return f && f.n >= 5 && Date.now() - f.at < 10 * 60 * 1000; }
function failed(ip) { const f = fails.get(ip) || { n: 0, at: 0 }; if (Date.now() - f.at > 10 * 60 * 1000) f.n = 0; f.n++; f.at = Date.now(); fails.set(ip, f); }

function login(user, password, ip) {
  if (!enabled()) return { ok: false, error: 'Admin is not set up (ADMIN_PASSWORD missing).' };
  if (locked(ip)) return { ok: false, error: 'Too many tries. Wait 10 minutes.' };
  if (!same(String(user || '').trim().toLowerCase(), USER().toLowerCase()) || !same(password || '', PASS())) { failed(ip); return { ok: false, error: 'Wrong name or password.' }; }
  fails.delete(ip);
  const exp = String(Date.now() + SESSION_MS);
  return { ok: true, cookie: `${COOKIE}=${exp}.${sign(exp)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_MS / 1000}` };
}

function isAdmin(req) {
  if (!enabled()) return false;
  const m = String(req.headers.cookie || '').match(new RegExp(COOKIE + '=(\\d+)\\.([a-f0-9]+)'));
  return Boolean(m && Number(m[1]) > Date.now() && same(m[2], sign(m[1])));
}

const logoutCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
const ipOf = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

module.exports = { enabled, login, isAdmin, logoutCookie, ipOf };

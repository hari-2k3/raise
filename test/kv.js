// Simulates two separate serverless instances sharing one Redis (mocked Upstash REST API).
const assert = require('assert');
const fs = require('fs'); const path = require('path');
const mem = new Map(); let calls = 0;
global.fetch = async (url, opt) => {
  calls++;
  assert.strictEqual(opt.headers.Authorization, 'Bearer TOK');
  const [c, k, v] = JSON.parse(opt.body);
  let result = null;
  if (c === 'GET') result = mem.has(k) ? mem.get(k) : null;
  else if (c === 'SET') { mem.set(k, v); result = 'OK'; }
  else if (c === 'DEL') { mem.delete(k); result = 1; }
  return { ok: true, json: async () => ({ result }) };
};
process.env.KV_REST_API_URL = 'https://kv.test'; process.env.KV_REST_API_TOKEN = 'TOK';

function freshInstance() { // a brand-new function instance: empty /tmp, no memory
  process.env.DATA_DIR = fs.mkdtempSync('/tmp/raise-kv-');
  for (const k of Object.keys(require.cache)) if (/\/lib\/(store|call|kv)\.js$/.test(k)) delete require.cache[k];
  const store = require('../lib/store'); store.load();
  return { store, call: require('../lib/call') };
}

(async () => {
  // Instance A: file a complaint through a call, step by step, saving state in Redis
  let A = freshInstance();
  await A.store.sync();
  await A.call.hydrate('c1');
  let s = A.call.getSession('c1', '+91 90000 11122', '1800 000 4401');
  await A.call.step(s, {}); await A.call.step(s, { speech: 'English' });
  await A.call.persist('c1'); await A.store.flush();

  // Instance B (different machine) continues the SAME call
  let B = freshInstance();
  await B.store.sync(); await B.call.hydrate('c1');
  s = B.call.getSession('c1', '+91 90000 11122', '1800 000 4401');
  assert.strictEqual(s.stage, 'speak', 'call state moved to instance B');
  await B.call.step(s, { speech: 'Street light not working in Adyar' });
  await B.call.persist('c1');
  // Instance C confirms and files
  let C = freshInstance();
  await C.store.sync(); await C.call.hydrate('c1');
  s = C.call.getSession('c1', '+91 90000 11122', '1800 000 4401');
  assert.strictEqual(s.stage, 'confirm');
  const out = await C.call.step(s, { digits: '1' });
  assert(out.created && out.created.length === 1);
  await C.call.persist('c1'); await C.store.flush();

  // A is still warm but holds an OLD copy of the call: it must pick up the newer state from Redis
  await A.store.sync(); await A.call.hydrate('c1');
  assert.strictEqual(A.call.getSession('c1', 'x', 'y').stage, 'more', 'warm instance refreshed from Redis');
  console.log('✔ Redis: a warm instance with stale call state is refreshed');

  // Instance D (officials' dashboard) sees the complaint, unverified, plus the SMS in the outbox
  let D = freshInstance();
  await D.store.sync();
  const c = D.store.byPhone('9000011122')[0];
  assert(c && c.verified === false && c.source === 'call');
  assert.strictEqual(D.store.messagesFor('9000011122').length, 1);
  console.log('✔ Redis: one call handled across 3 instances, complaint + SMS visible on a 4th (' + calls + ' Redis commands)');

  // Reads alone must not rewrite the database
  const before = calls; await D.store.sync(); await D.store.flush();
  assert.strictEqual(calls - before, 1, 'read-only request = 1 GET, no SET');
  console.log('✔ Redis: read-only request costs 1 command');

  // Without Redis keys nothing changes
  delete process.env.KV_REST_API_URL; const n = calls;
  const E = freshInstance(); await E.store.sync(); await E.store.flush();
  assert.strictEqual(calls, n); console.log('✔ no Redis keys: runs from local files as before');
})().catch(e => { console.error('✘', e.message); process.exit(1); });

// Simulates how Vercel calls the function after the rewrite: path arrives as ?__p=
const assert = require('assert'); const http = require('http');
process.env.DATA_DIR = require('fs').mkdtempSync('/tmp/raise-v-');
const handler = require('../api/index.js');
const srv = http.createServer(handler).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port;
  const get = async p => { const r = await fetch(base + p); return { s: r.status, t: await r.text() }; };
  try {
    let r = await get('/api/index?__p=/api/health'); assert(r.s === 200 && /"ok":true/.test(r.t), 'health via rewrite');
    r = await get('/api/index?city=chennai&__p=/api/official/overview'); assert(r.s === 200 && /complaints/.test(r.t), 'query string kept: ' + r.t.slice(0, 60));
    r = await get('/api/index?__p=/call'); assert(r.s === 200 && /Raise helpline/.test(r.t), '/call page');
    r = await get('/api/index?__p=/'); assert(r.s === 200 && /<html/.test(r.t), 'home page');
    const p = await fetch(base + '/api/index?__p=/api/call/sim', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ callId: 'v1', from: '+91 90000 11122', to: '1800 000 4401' }) });
    assert(p.status === 200 && /Raise தளத்திற்கு/.test(await p.text()), 'POST call sim via rewrite');
    console.log('✔ Vercel rewrite: API, query string, pages and POST all route correctly');
  } catch (e) { console.error('✘', e.message); process.exitCode = 1; }
  srv.close();
});

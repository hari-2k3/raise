process.env.DATA_DIR = require('fs').mkdtempSync('/tmp/raise-t-');
const store = require('../lib/store'); store.load();
const call = require('../lib/call');
const assert = require('assert');
(async () => {
  async function run(from, to, text) {
    const s = call.getSession('t' + from + Math.random(), from, to);
    let o = await call.step(s, {});
    o = await call.step(s, { speech: 'English' });
    o = await call.step(s, { speech: text });
    const heard = o.say.map(x => x.text).join(' | ');
    o = await call.step(s, { digits: '1' });
    return { s, o, spoken: o.say.map(x => x.text).join(' | '), heard };
  }
  // 1. unverified caller, Chennai number -> district from dialled number
  let r = await run('+91 90000 11122', '1800 000 4401', 'Garbage not collected near Koyambedu for three days');
  assert.strictEqual(r.s.city, 'chennai', 'district from dialled number');
  assert.strictEqual(r.s.verified, false);
  assert(!/KYC|verif/i.test(r.heard), 'agent must not mention KYC before the complaint is saved');
  assert(/KYC/.test(r.spoken), 'unverified caller hears the notice at the end');
  assert(r.o.messages.length === 1 && r.o.messages[0].channel === 'sms');
  const link = r.o.messages[0].link; assert(/\/\?v=/.test(link));
  let c = store.byPhone('9000011122')[0];
  assert.strictEqual(c.verified, false); assert.strictEqual(store.verifyState(c), 'pending');
  assert(Date.parse(c.verifyBy) - Date.now() > 23.9 * 3600e3);
  console.log('✔ unverified caller: silent mid-call, notice + SMS link at end, complaint', c.id, 'saved as unverified (due', c.verifyBy.slice(0,16) + ')');
  // 1b. other districts are not open yet: a short honest message, then hang up
  { const s = call.getSession('soon1', '+91 90000 11122', '1800 000 6101'); const o = await call.step(s, {});
    assert(o.hangup && /coming|soon|launching/i.test(o.say.map(x => x.text).join(' ')), 'Patna number says coming soon'); }
  // 1c. spoken language menu (Chennai: Tamil, English, Hindi), no keypad
  { const mk = id => call.getSession(id, '+91 90000 11122', '1800 000 4401');
    let s = mk('m1'); let o = await call.step(s, {});
    assert.strictEqual(o.listen, 'speech'); assert.deepStrictEqual(o.say.map(x => x.lang), ['ta', 'en', 'hi']);
    assert(/தமிழ் என்று சொல்லுங்கள்/.test(o.say[0].text) && /say English/.test(o.say[1].text) && /हिंदी कहें/.test(o.say[2].text));
    o = await call.step(s, { speech: 'Hindi please' }); assert.strictEqual(s.lang, 'hi'); assert.strictEqual(s.stage, 'speak');
    s = mk('m2'); await call.step(s, {}); o = await call.step(s, { speech: 'தமிழ்' }); assert.strictEqual(s.lang, 'ta');
    // silence: repeat once, then default to Tamil
    s = mk('m3'); await call.step(s, {}); o = await call.step(s, {});
    assert.strictEqual(s.stage, 'menu'); assert.strictEqual(o.say.length, 3); assert.strictEqual(o.silenceSec, 5);
    o = await call.step(s, {}); assert.strictEqual(s.stage, 'speak'); assert.strictEqual(s.lang, 'ta');
    // unclear: ask once more, then default to Tamil
    s = mk('m4'); await call.step(s, {}); o = await call.step(s, { speech: 'blah blah' });
    assert.strictEqual(s.stage, 'menu'); assert.strictEqual(o.listen, 'speech');
    o = await call.step(s, { speech: 'umm' }); assert.strictEqual(s.stage, 'speak'); assert.strictEqual(s.lang, 'ta');
    console.log('✔ spoken language menu: Tamil/English/Hindi, silence repeats once, unclear asks once, then Tamil'); }
  // 1d. "change the language to English" by voice, mid-call and in the app
  { const I = require('../public/i18n.js');
    for (const [t, want] of [['change the language to English', 'en'], ['Please switch to Hindi', 'hi'], ['மொழியை தமிழுக்கு மாற்று', 'ta'], ['भाषा हिंदी में बदलो', 'hi'], ['English', 'en']]) assert.strictEqual(I.languageCommand(t), want, t);
    for (const t of ['Street light not working in Adyar', 'The English medium school road has a pothole near Adyar and nobody is fixing it for many days now', '']) assert.strictEqual(I.languageCommand(t), null, t);
    const s = call.getSession('lc1', '+91 90000 11122', '1800 000 4401'); await call.step(s, {}); await call.step(s, { speech: 'தமிழ்' });
    const o = await call.step(s, { speech: 'change language to English' }); assert.strictEqual(s.lang, 'en'); assert(/Language changed/.test(o.say[0].text));
    console.log('✔ "change language to English" by voice (app + phone call), complaints are never mistaken for it'); }
  // 2. verified caller -> no notice, no messages, verified
  r = await run('+91 98765 43210', '1800 000 4401', 'Street light not working in Adyar');
  assert.strictEqual(r.s.verified, true); assert(!/KYC/.test(r.spoken)); assert(!r.o.messages.length);
  assert.strictEqual(store.byPhone('9876543210')[0].verified, true);
  console.log('✔ verified caller: no KYC talk, complaint verified');
  // 3. duplicate: unverified caller reports same issue as an existing one -> merged, counted as unverified
  const before = store.byCity('chennai').find(x => x.area === 'Adyar' && x.category === store.byPhone('9876543210')[0].category);
  r = await run('+91 90000 33344', '1800 000 4401', 'Street light not working in Adyar');
  const dup = store.byPhone('9000033344')[0];
  assert(dup.duplicateOf, 'linked to existing'); assert.strictEqual(dup.verified, false);
  const root = store.byCity('chennai').find(x => x.id === dup.duplicateOf);
  assert(root.unverifiedSupporters >= 1);
  console.log('✔ duplicate merged into', root.id, 'as unverified supporter (+' + root.unverifiedSupporters + ')');
  // 4. verification inside 24h upgrades
  assert.strictEqual(store.registerCitizen({ phone: '9000011122', name: 'X', via: 't' }), 1);
  c = store.byPhone('9000011122')[0]; assert.strictEqual(c.verified, true);
  console.log('✔ KYC completed within 24h -> complaint upgraded to verified');
  // 5. after 24h -> expired, not upgraded
  const c2 = store.byPhone('9000033344')[0]; c2.verifyBy = new Date(Date.now() - 1000).toISOString();
  assert.strictEqual(store.verifyState(c2), 'expired');
  assert.strictEqual(store.registerCitizen({ phone: '9000033344', name: 'Y', via: 't' }), 0);
  assert.strictEqual(store.byPhone('9000033344')[0].verified, false);
  console.log('✔ KYC after 24h -> stays unverified (expired)');
  // 6. token prefill
  assert.strictEqual(store.phoneForToken(link.split('v=')[1]), '9000011122');
  console.log('✔ link token resolves to the caller number');
  // Hindi end-of-call text exists (Hindi is offered on the Chennai line)
  { const sH = call.getSession('hk1', '+91 90000 55566', '1800 000 4401'); await call.step(sH, {}); await call.step(sH, { speech: 'हिंदी' });
    await call.step(sH, { speech: 'Koyambedu mein sadak par gadda hai' }); const oH = await call.step(sH, { digits: '1' });
    assert(/केवाईसी/.test(oH.say.map(x => x.text).join(' ')), 'Hindi KYC notice');
    console.log('✔ Hindi caller on the Chennai line gets the notice in Hindi'); }
})().catch(e => { console.error('✘', e.message); process.exit(1); });
// ---- Fast2SMS wiring (fetch is mocked: no real SMS is sent in tests) ----
(async () => {
  const sms = require('../lib/sms');
  const calls = [];
  global.fetch = async (url, opt) => { calls.push({ url: String(url), auth: opt.headers.authorization }); return { ok: true, json: async () => ({ return: true, request_id: 'r1', message: ['Message sent successfully'] }) }; };
  assert.strictEqual(sms.enabled(), false);
  assert.strictEqual((await sms.send('9000011122', 'x')).skipped !== undefined, true);
  process.env.FAST2SMS_API_KEY = 'KEY123';
  assert.strictEqual((await sms.send('12345', 'x')).ok, false);
  const ok = await sms.send('9000011122', 'hello');
  assert(ok.ok && calls[0].auth === 'KEY123' && /route=q/.test(calls[0].url) && /numbers=9000011122/.test(calls[0].url));
  // browser demo must NOT send; a live phone call must
  const mk = async live => { const s = call.getSession('sms' + Math.random(), '+91 90000 77788', '1800 000 4401'); s.live = live; await call.step(s, {}); await call.step(s, { speech: 'English' }); await call.step(s, { speech: 'Street light not working in Adyar' }); return call.step(s, { digits: '1' }); };
  calls.length = 0; let o = await mk(false); await new Promise(r => setTimeout(r, 50));
  assert.strictEqual(calls.length, 0); assert.strictEqual(o.messages[0].status, 'demo');
  o = await mk(true); await new Promise(r => setTimeout(r, 50));
  assert.strictEqual(calls.length, 1); assert.strictEqual(o.messages[0].status === 'sending' || o.messages[0].status === 'sent', true);
  console.log('✔ Fast2SMS: real SMS only on live calls (mocked), demo calls never send');
  delete process.env.FAST2SMS_API_KEY;
})().catch(e => { console.error('✘', e.message); process.exit(1); });

process.env.DATA_DIR = require('fs').mkdtempSync('/tmp/raise-t-');
const store = require('../lib/store'); store.load();
const call = require('../lib/call');
const assert = require('assert');
(async () => {
  async function run(from, to, text) {
    const s = call.getSession('t' + from + Math.random(), from, to);
    let o = await call.step(s, {});
    o = await call.step(s, { digits: '4' });
    o = await call.step(s, { speech: text });
    const heard = o.say.map(x => x.text).join(' | ');
    o = await call.step(s, { digits: '1' });
    return { s, o, spoken: o.say.map(x => x.text).join(' | '), heard };
  }
  // 1. unverified caller, Patna number -> district from dialled number
  let r = await run('+91 90000 11122', '1800 000 6101', 'Garbage not collected near Boring Road for three days');
  assert.strictEqual(r.s.city, 'patna', 'district from dialled number');
  assert.strictEqual(r.s.verified, false);
  assert(!/KYC|verif/i.test(r.heard), 'agent must not mention KYC before the complaint is saved');
  assert(/KYC/.test(r.spoken), 'unverified caller hears the notice at the end');
  assert(r.o.messages.length === 2 && r.o.messages.map(m => m.channel).sort().join() === 'sms,whatsapp');
  const link = r.o.messages[0].link; assert(/\/\?v=/.test(link));
  let c = store.byPhone('9000011122')[0];
  assert.strictEqual(c.verified, false); assert.strictEqual(store.verifyState(c), 'pending');
  assert(Date.parse(c.verifyBy) - Date.now() > 23.9 * 3600e3);
  console.log('✔ unverified caller: silent mid-call, notice + SMS/WhatsApp at end, complaint', c.id, 'saved as unverified (due', c.verifyBy.slice(0,16) + ')');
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
  // Tamil end-of-call text exists
  const t = await run('+91 90000 55566', '1800 000 3301', 'বেহালায় রাস্তায় বড় গর্ত আছে'); console.log('  bn notice spoken:', /কেওয়াইসি/.test(t.spoken) || t.spoken.slice(0,80));
})().catch(e => { console.error('✘', e.message); process.exit(1); });

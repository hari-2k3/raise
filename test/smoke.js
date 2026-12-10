// Quick checks for the rule engine. Run: npm test
const assert = require('assert');
const { analyzeWithRules } = require('../lib/analyze');

const cases = [
  { text: 'அண்ணா நகர் 5வது தெருவில் மூணு நாளா தண்ணி வரல', lang: 'ta', city: 'chennai', cats: ['water'], area: 'Anna Nagar', urgency: 'high' },
  { text: 'Hamare mohalle mein teen din se paani nahi aa raha, Kankarbagh', lang: 'hi', city: 'patna', cats: ['water'], area: 'Kankarbagh' },
  { text: 'कंकड़बाग में तीन दिन से पानी नहीं आ रहा है', lang: 'hi', city: 'patna', cats: ['water'], area: 'Kankarbagh', urgency: 'high' },
  { text: 'बोरिंग रोड पर बहुत बड़ा गड्ढा है', lang: 'hi', city: 'patna', cats: ['roads'], area: 'Boring Road' },
  { text: 'கோயம்பேட்டில் குப்பை அள்ளவே இல்லை', lang: 'ta', city: 'chennai', cats: ['garbage'], area: 'Koyambedu' },
  { text: 'Pothole on the main road in Porur', lang: 'en', city: 'chennai', cats: ['roads'], area: 'Porur' },
  { text: 'Street light not working in Adyar', lang: 'en', city: 'chennai', cats: ['streetlight'], area: 'Adyar' },
  { text: 'বেহালায় নর্দমা উপচে রাস্তায় জল জমে আছে', lang: 'bn', city: 'kolkata', cats: ['drainage'], area: 'Behala' },
  { text: 'Garbage not collected and street light broken in Velachery', lang: 'en', city: 'chennai', cats: ['garbage', 'streetlight'], area: 'Velachery' },
  { text: 'Ward 12 la current illa since morning', lang: 'en', city: 'chennai', cats: ['electricity'], area: 'Ward 12' }
];

let pass = 0;
for (const c of cases) {
  const r = analyzeWithRules(c);
  try {
    assert.ok(r.issues, 'expected issues for: ' + c.text + ' got ' + JSON.stringify(r));
    assert.deepStrictEqual(r.issues.map(i => i.category).sort(), [...c.cats].sort());
    assert.strictEqual(r.issues[0].area, c.area);
    if (c.urgency) assert.strictEqual(r.issues[0].urgency, c.urgency);
    pass++;
    console.log('✔', c.text, '->', r.readback);
  } catch (err) {
    console.log('✘', c.text, '\n  ', err.message);
  }
}

// Missing location -> ask "which area?"
const noLoc = analyzeWithRules({ text: 'Teen din se paani nahi aa raha', lang: 'hi', city: 'patna' });
assert.ok(noLoc.needsLocation, 'should ask for location');
const withLoc = analyzeWithRules({ text: 'Rajendra Nagar', lang: 'hi', city: 'patna', previous: 'Teen din se paani nahi aa raha' });
assert.strictEqual(withLoc.issues[0].category, 'water');
assert.strictEqual(withLoc.issues[0].area, 'Rajendra Nagar');
console.log('✔ asks for location, then merges the answer:', withLoc.readback);

// Not a complaint
assert.ok(analyzeWithRules({ text: 'hello', lang: 'en', city: 'chennai' }).notUnderstood);
console.log('✔ "hello" is not treated as a complaint');

console.log(`\n${pass}/${cases.length} language cases passed`);
if (pass !== cases.length) process.exit(1);

// ---- Phone-call flow (lib/call.js) ----
(async () => {
  process.env.DATA_DIR = require('os').tmpdir() + '/raise-smoke-' + process.pid; // never touch real data
  require('../lib/store').load();
  const call = require('../lib/call');
  const s = call.getSession('smoke-1', '+910000000000');
  const out = [];
  out.push(await call.step(s, {}));                                              // menu
  out.push(await call.step(s, { speech: 'English' }));                                 // English -> speak
  out.push(await call.step(s, { speech: 'Street light not working in Adyar' })); // read back
  out.push(await call.step(s, { digits: '1' }));                                 // confirm -> filed
  assert.strictEqual(out[0].listen, 'speech');
  assert.strictEqual(out[1].listen, 'speech');
  assert.strictEqual(out[2].listen, 'both'); // yes/no by voice or keypad
  assert.ok(out[3].created && out[3].created[0].startsWith('RA-'), 'complaint should be filed from the call');
  const bye = await call.step(s, {});
  assert.strictEqual(bye.hangup, true);
  const xml = call.toTwiML(out[0], '/api/call/twilio');
  assert.ok(xml.includes('<Gather') && xml.includes('<Say'));
  console.log('✔ phone-call flow: menu -> speak -> confirm -> filed ->', out[3].created[0]);
})().catch(err => { console.log('✘ phone-call flow\n  ', err.message); process.exitCode = 1; });

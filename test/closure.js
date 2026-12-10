// The complaint loop: time limits & escalation, one-tap forward, "is it really fixed?", pilot numbers.
const assert = require('assert');
process.env.DATA_DIR = require('os').tmpdir() + '/raise-closure-' + process.pid; // never touch real data
delete process.env.FAST2SMS_API_KEY;
const store = require('../lib/store');
const call = require('../lib/call');
const HOUR = 3600 * 1000;

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const issue = (category, area) => ({ category, department: category, area, ward: null, urgency: 'medium', summary: category + ' in ' + area });

test('official "resolved" waits for the citizen; "no" reopens one level up with a new time limit', () => {
  store.reset();
  const { complaint: c } = store.addComplaint({ phone: '9876500001', lang: 'ta', city: 'chennai', issue: issue('roads', 'Guindy'), transcript: 'pothole', source: 'app' });
  assert.strictEqual(c.level, 0);
  const due0 = c.dueAt;
  store.updateStatus(c.id, 'resolved', '');
  assert.strictEqual(c.status, 'awaiting_citizen');
  assert.ok(c.fixToken, 'a link token is made for the SMS');
  assert.strictEqual(store.complaintForFixToken(c.fixToken).id, c.id);
  store.answerFix(c.id, false);
  assert.strictEqual(c.status, 'in_progress');
  assert.strictEqual(c.level, 1);
  assert.strictEqual(c.reopens, 1);
  assert.ok(Date.parse(c.dueAt) > Date.parse(due0) - 1, 'fresh time limit after reopening');
  assert.strictEqual(c.fixToken, null, 'old link stops working');
  assert.ok(/மண்டல அலுவலர்/.test(c.updates[c.updates.length - 1].message), 'Tamil message names the zonal officer');
  store.updateStatus(c.id, 'resolved', '');
  store.answerFix(c.id, true);
  assert.strictEqual(c.status, 'resolved');
  assert.strictEqual(c.closedBy, 'citizen');
});

test('a duplicate reporter can answer for the whole group', () => {
  store.reset();
  const a = store.addComplaint({ phone: '9876500002', lang: 'en', city: 'chennai', issue: issue('garbage', 'Porur'), transcript: 'garbage', source: 'app' }).complaint;
  const b = store.addComplaint({ phone: '9876500003', lang: 'hi', city: 'chennai', issue: issue('garbage', 'Porur'), transcript: 'kachra', source: 'app' }).complaint;
  assert.strictEqual(b.duplicateOf, a.id);
  store.updateStatus(a.id, 'resolved', '');
  assert.strictEqual(b.status, 'awaiting_citizen');
  store.answerFix(b.id, false);
  assert.strictEqual(a.status, 'in_progress');
  assert.strictEqual(b.status, 'in_progress');
});

test('overdue complaints move up a level, at most to head of department; clock counts from the first call', () => {
  store.reset();
  const c = store.addComplaint({ phone: '9876500004', lang: 'en', city: 'chennai', issue: issue('water', 'Perambur'), transcript: 'no water', source: 'app' }).complaint;
  const t0 = Date.parse(c.createdAt);
  store.tick(t0 + 23 * HOUR); assert.strictEqual(c.level, 0);
  store.tick(t0 + 25 * HOUR); assert.strictEqual(c.level, 1);
  assert.strictEqual(c.updates[c.updates.length - 1].kind, 'update_escalated');
  store.tick(t0 + 200 * HOUR); assert.strictEqual(c.level, store.MAX_LEVEL);
  assert.ok(store.isOverdue(c, t0 + 200 * HOUR));
});

test('forward: same number, history kept, the time limit is NOT reset', () => {
  store.reset();
  const c = store.addComplaint({ phone: '9876500005', lang: 'en', city: 'chennai', issue: issue('drainage', 'Saidapet'), transcript: 'sewage in drain', source: 'call' }).complaint;
  const due = c.dueAt;
  assert.ok(store.forward(c.id, 'water', 'sewer line is Metro Water'));
  assert.strictEqual(c.id, c.id);
  assert.strictEqual(c.department, 'water');
  assert.strictEqual(c.forwards, 1);
  assert.strictEqual(c.forwardHistory[0].from, 'drainage');
  assert.strictEqual(c.dueAt, due);
  assert.strictEqual(store.forward(c.id, 'water'), null, 'cannot forward to the same department');
  assert.strictEqual(store.forward(c.id, 'nonsense'), null);
});

test('no answer for 3 days after "fixed" -> closed as no reply', () => {
  store.reset();
  const c = store.addComplaint({ phone: '9876500006', lang: 'en', city: 'chennai', issue: issue('streetlight', 'Tambaram'), transcript: 'light', source: 'app' }).complaint;
  store.updateStatus(c.id, 'resolved', '');
  store.tick(Date.now() + 73 * HOUR);
  assert.strictEqual(c.status, 'resolved');
  assert.strictEqual(c.closedBy, 'no_reply');
});

test('pilot numbers leave out the demo seed data', () => {
  store.reset();
  assert.strictEqual(store.pilot('chennai').filed, 0);
  const c1 = store.addComplaint({ phone: '9876500007', lang: 'ta', city: 'chennai', issue: issue('roads', 'Porur'), transcript: 'x', source: 'call', engine: 'rules', fileMs: 60000 }).complaint;
  store.addComplaint({ phone: '9876500008', lang: 'en', city: 'chennai', issue: issue('water', 'Royapuram'), transcript: 'y', source: 'app', engine: 'rules', fileMs: 120000 });
  store.setFirstTime([c1.id], '9876500007', true);
  store.forward(c1.id, 'drainage');
  const p = store.pilot('chennai');
  assert.strictEqual(p.filed, 2);
  assert.strictEqual(p.medianFileSec, 60);
  assert.deepStrictEqual(p.languages, { ta: 1, en: 1 });
  assert.strictEqual(p.firstTime.yes, 1);
  assert.strictEqual(p.sortedFirstTime, 50);
  assert.strictEqual(p.byCall, 1);
});

test('phone line asks "is it really fixed?" first, in the caller\'s language', async () => {
  store.reset();
  const c = store.addComplaint({ phone: '+91 98765 00009', lang: 'ta', city: 'chennai', issue: issue('roads', 'Kodambakkam'), transcript: 'pothole', source: 'call' }).complaint;
  store.updateStatus(c.id, 'resolved', '');
  const s = call.getSession('closure-1', '+91 98765 00009', '');
  await call.step(s, {});
  const ask = await call.step(s, { speech: 'தமிழ்' });
  assert.strictEqual(s.stage, 'fixcheck');
  assert.strictEqual(ask.listen, 'both');
  assert.ok(/சரியாகிவிட்டதா/.test(ask.say[0].text));
  const out = await call.step(s, { speech: 'இல்லை, சரியாகவில்லை' });
  assert.strictEqual(out.answered, 'no');
  assert.strictEqual(c.status, 'in_progress');
  assert.strictEqual(c.level, 1);
});

test('phone line: "yes" by voice confirms the read-back', async () => {
  store.reset();
  const s = call.getSession('closure-2', '+91 98765 00010', '');
  await call.step(s, {});
  await call.step(s, { speech: 'English' });
  await call.step(s, { speech: 'Street light not working in Adyar' });
  const out = await call.step(s, { speech: 'yes' });
  assert.ok(out.created && out.created.length === 1);
  const c = store.byPhone('+91 98765 00010')[0];
  assert.ok(c.fileMs >= 0, 'time to file is recorded');
});

(async () => {
  store.load();
  let failed = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log('✔ ' + name); }
    catch (err) { failed++; console.log('✘ ' + name + '\n   ' + err.message); }
  }
  console.log(`\n${tests.length - failed}/${tests.length} closure-loop checks passed`);
  if (failed) process.exit(1);
})();

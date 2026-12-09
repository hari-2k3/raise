// Phone-call flow for Raise ("Call Raise").
// One small state machine, used by two front doors:
//   1. /api/call/twilio  - a real phone number (Twilio-style webhooks, returns TwiML)
//   2. /api/call/sim     - the in-browser "Call Raise" demo screen (returns JSON)
// Both reuse the same understanding engine and the same complaint store as the app.

const I18N = require('../public/i18n.js');
const store = require('./store');
const { analyze } = require('./analyze');

// Menu order. Each language is spoken in its own language.
const MENU = [
  { digit: '1', lang: 'ta' },
  { digit: '2', lang: 'hi' },
  { digit: '3', lang: 'bn' },
  { digit: '4', lang: 'en' }
];
const CITY_FOR_LANG = { ta: 'chennai', hi: 'patna', bn: 'kolkata', en: 'chennai' };
const SPEECH = { ta: 'ta-IN', hi: 'hi-IN', bn: 'bn-IN', en: 'en-IN' };

const P = {
  welcome: {
    en: 'Welcome to Raise. Just say your problem.',
    ta: 'Raise-க்கு வரவேற்கிறோம். உங்கள் பிரச்சனையைச் சொல்லுங்கள்.',
    hi: 'Raise में आपका स्वागत है। बस अपनी समस्या बताइए।',
    bn: 'Raise-এ স্বাগতম। শুধু আপনার সমস্যাটা বলুন।'
  },
  menu: {
    en: 'For English, press 4.',
    ta: 'தமிழுக்கு 1-ஐ அழுத்துங்கள்.',
    hi: 'हिन्दी के लिए 2 दबाइए।',
    bn: 'বাংলার জন্য 3 চাপুন।'
  },
  speak: {
    en: 'Please tell me your problem and the place. Pause when you finish.',
    ta: 'உங்கள் பிரச்சனையையும் இடத்தையும் சொல்லுங்கள். சொல்லி முடித்ததும் சற்று நிறுத்துங்கள்.',
    hi: 'अपनी समस्या और जगह बताइए। बोलने के बाद थोड़ा रुकिए।',
    bn: 'আপনার সমস্যা আর জায়গাটা বলুন। বলা শেষে একটু থামুন।'
  },
  retry: {
    en: "Sorry, I didn't catch that. Please say it once more.",
    ta: 'மன்னிக்கவும், புரியவில்லை. மீண்டும் ஒருமுறை சொல்லுங்கள்.',
    hi: 'माफ़ कीजिए, समझ नहीं आया। एक बार फिर बताइए।',
    bn: 'দুঃখিত, বুঝতে পারিনি। আরেকবার বলুন।'
  },
  confirm: {
    en: 'Press 1 for yes, or 2 to say it again.',
    ta: 'ஆம் என்றால் 1-ஐ, மீண்டும் சொல்ல 2-ஐ அழுத்துங்கள்.',
    hi: 'हाँ के लिए 1, दोबारा बताने के लिए 2 दबाइए।',
    bn: 'হ্যাঁ হলে 1, আবার বলতে 2 চাপুন।'
  },
  more: {
    en: 'To file another complaint, press 1. Otherwise you can hang up.',
    ta: 'இன்னொரு புகாரைப் பதிவு செய்ய 1-ஐ அழுத்துங்கள். இல்லையெனில் அழைப்பை முடிக்கலாம்.',
    hi: 'एक और शिकायत दर्ज करने के लिए 1 दबाइए। नहीं तो आप कॉल काट सकते हैं।',
    bn: 'আরেকটা অভিযোগ জানাতে 1 চাপুন। না হলে ফোন রেখে দিতে পারেন।'
  },
  bye: { en: 'Thank you.', ta: 'நன்றி.', hi: 'धन्यवाद।', bn: 'ধন্যবাদ।' },
  wrongKey: {
    en: 'Please press 1 or 2.',
    ta: '1 அல்லது 2-ஐ அழுத்துங்கள்.',
    hi: 'कृपया 1 या 2 दबाइए।',
    bn: 'অনুগ্রহ করে 1 বা 2 চাপুন।'
  }
};

// ---- sessions (in memory; calls are short) ----
const sessions = new Map();
const TTL_MS = 30 * 60 * 1000;
function getSession(id, from) {
  const now = Date.now();
  for (const [k, s] of sessions) if (now - s.at > TTL_MS) sessions.delete(k);
  let s = sessions.get(id);
  if (!s) {
    s = { id, from: String(from || 'caller').slice(0, 20), stage: 'menu', lang: 'en', city: 'chennai', tries: 0, previous: null, pending: null, at: now };
    sessions.set(id, s);
  }
  s.at = now;
  return s;
}
function endSession(id) { sessions.delete(id); }

const line = (lang, text) => ({ lang, text });
function menuLines() {
  const out = [line('en', P.welcome.en)];
  for (const m of MENU) out.push(line(m.lang, P.menu[m.lang]));
  return out;
}

// ---- the state machine ----
// input: { digits: '1', speech: 'text' }   (either may be empty at the start of a call)
// returns: { say: [{lang,text}], listen: 'dtmf'|'speech'|'both'|null, lang, hangup }
async function step(session, input) {
  const digits = String((input && input.digits) || '').trim();
  const speech = String((input && input.speech) || '').trim();
  const L = session.lang;
  const reply = (say, listen, extra) => Object.assign({ say, listen, lang: session.lang, hangup: false }, extra || {});

  // 1. language menu
  if (session.stage === 'menu') {
    const pick = MENU.find(m => m.digit === digits);
    if (!pick) return reply(menuLines(), 'dtmf');
    session.lang = pick.lang;
    session.city = CITY_FOR_LANG[pick.lang];
    session.stage = 'speak';
    return reply([line(pick.lang, P.speak[pick.lang])], 'speech');
  }

  // 2. the caller tells their problem (or the place, when we asked for it)
  if (session.stage === 'speak' || session.stage === 'place') {
    if (!speech) {
      session.tries += 1;
      if (session.tries >= 3) return giveUp(session);
      return reply([line(L, P.retry[L])], 'speech');
    }
    const result = await analyze({ text: speech, lang: L, city: session.city, previous: session.stage === 'place' ? session.previous : null });
    if (result.noSpeech || result.notUnderstood) {
      session.tries += 1;
      if (session.tries >= 3) return giveUp(session, speech);
      session.stage = 'speak';
      session.previous = null;
      return reply([line(L, P.retry[L])], 'speech');
    }
    if (result.needsLocation) {
      session.previous = result.fullText || speech;
      session.stage = 'place';
      session.tries = 0;
      return reply([line(L, I18N.t('askLocation', L))], 'speech');
    }
    session.pending = { result, transcript: result.fullText || speech };
    session.stage = 'confirm';
    session.tries = 0;
    return reply([line(L, result.readback), line(L, P.confirm[L])], 'dtmf');
  }

  // 3. confirm
  if (session.stage === 'confirm') {
    if (digits === '2') {
      session.stage = 'speak'; session.previous = null; session.pending = null;
      return reply([line(L, P.speak[L])], 'speech');
    }
    if (digits !== '1') return reply([line(L, P.wrongKey[L]), line(L, P.confirm[L])], 'dtmf');
    const { result, transcript } = session.pending;
    const created = result.issues.slice(0, 5).map(issue => {
      const clean = {
        category: I18N.CATEGORIES[issue.category] ? issue.category : 'other',
        area: String(issue.area || 'Unknown area').slice(0, 80),
        ward: Number.isFinite(issue.ward) ? issue.ward : null,
        urgency: ['high', 'medium', 'low'].includes(issue.urgency) ? issue.urgency : 'medium',
        summary: String(issue.summary || '').slice(0, 200)
      };
      clean.department = clean.category;
      const out = store.addComplaint({ phone: session.from, lang: L, city: result.city || session.city, issue: clean, transcript: String(transcript).slice(0, 2000), confidence: result.confidence, source: 'call', engine: result.engine });
      return { id: out.complaint.id, category: out.complaint.category, duplicateOf: out.duplicateOf };
    });
    const say = [];
    for (const c of created) {
      say.push(line(L, I18N.t('filed', L, { dept: I18N.dept(c.category, L), id: I18N.spellId(c.id) })));
      if (c.duplicateOf) say.push(line(L, I18N.t('duplicate', L)));
    }
    say.push(line(L, P.more[L]));
    session.stage = 'more'; session.pending = null; session.previous = null;
    return reply(say, 'dtmf', { created: created.map(c => c.id) });
  }

  // 4. another complaint?
  if (session.stage === 'more') {
    if (digits === '1') { session.stage = 'speak'; return reply([line(L, P.speak[L])], 'speech'); }
    if (!digits) return reply([line(L, P.bye[L])], null, { hangup: true });
    return reply([line(L, P.more[L])], 'dtmf');
  }

  return reply([line('en', P.bye.en)], null, { hangup: true });
}

// After three failed tries, take a callback request so a person can ring them back.
function giveUp(session, heard) {
  const L = session.lang;
  store.addCallback({ phone: session.from, lang: L, city: session.city, transcript: heard ? String(heard).slice(0, 500) : '(unclear audio)' });
  return { say: [line(L, I18N.t('callbackDone', L)), line(L, P.bye[L])], listen: null, lang: L, hangup: true };
}

// ---- Twilio-style TwiML ----
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Voice names: override with env if your provider has different ones.
const VOICE = {
  en: process.env.CALL_VOICE_EN || 'Polly.Aditi',
  hi: process.env.CALL_VOICE_HI || 'Polly.Aditi',
  ta: process.env.CALL_VOICE_TA || 'Google.ta-IN-Standard-A',
  bn: process.env.CALL_VOICE_BN || 'Google.bn-IN-Standard-A'
};
function toTwiML(out, action) {
  const say = out.say.map(s => `<Say voice="${esc(VOICE[s.lang] || VOICE.en)}" language="${SPEECH[s.lang] || 'en-IN'}">${esc(s.text)}</Say>`).join('');
  if (out.hangup || !out.listen) return `<?xml version="1.0" encoding="UTF-8"?><Response>${say}<Hangup/></Response>`;
  const input = out.listen === 'speech' ? 'speech' : out.listen === 'dtmf' ? 'dtmf' : 'speech dtmf';
  const attrs = [`input="${input}"`, `action="${esc(action)}"`, 'method="POST"', 'timeout="6"', 'speechTimeout="auto"',
    out.listen === 'dtmf' ? 'numDigits="1"' : `language="${SPEECH[out.lang] || 'en-IN'}"`].join(' ');
  // If the caller says/presses nothing, Twilio falls through to the next verb, which sends them back to the same step.
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Gather ${attrs}>${say}</Gather><Redirect method="POST">${esc(action)}</Redirect></Response>`;
}

module.exports = { step, getSession, endSession, toTwiML, menuLines, SPEECH, MENU };

// Phone-call flow for Raise ("Call Raise").
// One small state machine, used by two front doors:
//   1. /api/call/twilio  - a real phone number (Twilio-style webhooks, returns TwiML)
//   2. /api/call/sim     - the in-browser "Call Raise" demo screen (returns JSON)
// Both reuse the same understanding engine and the same complaint store as the app.

const I18N = require('../public/i18n.js');
const store = require('./store');
const { analyze } = require('./analyze');
const { CITIES, helplineCity } = require('./geo');
const sms = require('./sms');
const kv = require('./kv');

// The language menu is spoken, never keyed: the caller just says the language. Each district offers its own
// languages (see CITIES[..].langs in geo.js), local language first. Words we accept for each choice:
const SAY = {
  ta: ['tamil', 'தமிழ்', 'தமிழில்', 'தமிழ', 'தமில்', 'तमिल'],
  en: ['english', 'இங்கிலீஷ்', 'இங்கிலிஷ்', 'ஆங்கிலம்', 'ஆங்கிலத்தில்', 'इंग्लिश', 'अंग्रेज़ी', 'अंग्रेजी', 'ইংরেজি', 'ইংলিশ'],
  hi: ['hindi', 'हिंदी', 'हिन्दी', 'ஹிந்தி', 'இந்தி', 'ஹிந்தியில்', 'হিন্দি'],
  bn: ['bengali', 'bangla', 'বাংলা', 'বাঙালি', 'बांग्ला', 'பெங்காலி', 'வங்காளம்']
};
const SPEECH = { ta: 'ta-IN', hi: 'hi-IN', bn: 'bn-IN', en: 'en-IN' };

const P = {
  greet: {
    en: 'Welcome to Raise.',
    ta: 'Raise தளத்திற்கு உங்களை வரவேற்கிறோம்.',
    hi: 'Raise में आपका स्वागत है।',
    bn: 'Raise-এ স্বাগতম।'
  },
  choose: {
    en: 'To continue in English, say English.',
    ta: 'தமிழில் தொடர, தமிழ் என்று சொல்லுங்கள்.',
    hi: 'हिंदी में जारी रखने के लिए, हिंदी कहें।',
    bn: 'বাংলায় চালিয়ে যেতে, বাংলা বলুন।'
  },
  soon: {
    en: 'Raise is launching in {city} soon. For now it is live only in Chennai. Thank you.',
    ta: 'Raise விரைவில் {city}-ல் தொடங்கும். இப்போது சென்னையில் மட்டும் செயல்படுகிறது. நன்றி.',
    hi: 'Raise जल्द ही {city} में शुरू होगा। अभी यह सिर्फ़ चेन्नई में चालू है। धन्यवाद।',
    bn: 'Raise শীঘ্রই {city}-এ চালু হবে। এখন শুধু চেন্নাইয়ে চালু আছে। ধন্যবাদ।'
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
    en: 'Say yes, or press 1. To say it again, say no, or press 2.',
    ta: 'ஆம் என்று சொல்லுங்கள், அல்லது 1-ஐ அழுத்துங்கள். மீண்டும் சொல்ல, இல்லை என்று சொல்லுங்கள், அல்லது 2-ஐ அழுத்துங்கள்.',
    hi: 'हाँ कहिए, या 1 दबाइए। दोबारा बताने के लिए नहीं कहिए, या 2 दबाइए।',
    bn: 'হ্যাঁ বলুন, বা 1 চাপুন। আবার বলতে না বলুন, বা 2 চাপুন।'
  },
  yesNoAgain: {
    en: 'Please say yes or no.',
    ta: 'ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.',
    hi: 'कृपया हाँ या नहीं कहिए।',
    bn: 'অনুগ্রহ করে হ্যাঁ বা না বলুন।'
  },
  more: {
    en: 'To file another complaint, press 1. Otherwise you can hang up.',
    ta: 'இன்னொரு புகாரைப் பதிவு செய்ய 1-ஐ அழுத்துங்கள். இல்லையெனில் அழைப்பை முடிக்கலாம்.',
    hi: 'एक और शिकायत दर्ज करने के लिए 1 दबाइए। नहीं तो आप कॉल काट सकते हैं।',
    bn: 'আরেকটা অভিযোগ জানাতে 1 চাপুন। না হলে ফোন রেখে দিতে পারেন।'
  },
  // Spoken only AFTER the complaint is saved, and only to callers whose KYC is not complete.
  // The agent never mentions KYC earlier, so the caller (usually upset) is not turned away mid-call.
  kyc: {
    en: 'Your complaint is saved. But your identity verification, called KYC, is not complete. We have sent a link by SMS to this number. Please complete it within 24 hours. Until then, your complaint will not be prioritized.',
    ta: 'உங்கள் புகார் பதிவு செய்யப்பட்டுள்ளது. ஆனால் உங்கள் அடையாளச் சரிபார்ப்பு, அதாவது கேஒய்சி, இன்னும் முடியவில்லை. இந்த எண்ணுக்கு ஒரு இணைப்பை எஸ்எம்எஸ் ஆக அனுப்பியுள்ளோம். 24 மணி நேரத்துக்குள் அதை முடித்துவிடுங்கள். அதுவரை உங்கள் புகாருக்கு முன்னுரிமை வழங்கப்படாது.',
    hi: 'आपकी शिकायत दर्ज हो गई है। लेकिन आपका पहचान सत्यापन, यानी केवाईसी, पूरा नहीं हुआ है। हमने इस नंबर पर एसएमएस से एक लिंक भेजा है। कृपया 24 घंटे के भीतर इसे पूरा कीजिए। तब तक आपकी शिकायत को प्राथमिकता नहीं दी जाएगी।',
    bn: 'আপনার অভিযোগ নথিভুক্ত হয়েছে। কিন্তু আপনার পরিচয় যাচাই, মানে কেওয়াইসি, এখনও সম্পূর্ণ হয়নি। আমরা এই নম্বরে এসএমএসে একটি লিংক পাঠিয়েছি। অনুগ্রহ করে ২৪ ঘণ্টার মধ্যে এটি সম্পূর্ণ করুন। ততক্ষণ আপনার অভিযোগকে অগ্রাধিকার দেওয়া হবে না।'
  },
  sms: {
    en: 'Raise: complaint {ids} saved. Verify your identity within 24 hours so it can be prioritized: {link}',
    ta: 'Raise: புகார் {ids} பதிவானது. முன்னுரிமை பெற 24 மணி நேரத்துக்குள் அடையாளத்தைச் சரிபார்க்கவும்: {link}',
    hi: 'Raise: शिकायत {ids} दर्ज हुई। प्राथमिकता के लिए 24 घंटे में सत्यापन करें: {link}',
    bn: 'Raise: অভিযোগ {ids} নথিভুক্ত। অগ্রাধিকারের জন্য ২৪ ঘণ্টার মধ্যে যাচাই করুন: {link}'
  },
  bye: { en: 'Thank you.', ta: 'நன்றி.', hi: 'धन्यवाद।', bn: 'ধন্যবাদ।' },
  wrongKey: {
    en: 'Please say yes or no, or press 1 or 2.',
    ta: 'ஆம் அல்லது இல்லை என்று சொல்லுங்கள், அல்லது 1 அல்லது 2-ஐ அழுத்துங்கள்.',
    hi: 'कृपया हाँ या नहीं कहिए, या 1 या 2 दबाइए।',
    bn: 'অনুগ্রহ করে হ্যাঁ বা না বলুন, অথবা 1 বা 2 চাপুন।'
  }
};

// ---- sessions (in memory; calls are short) ----
const sessions = new Map();
const TTL_MS = 30 * 60 * 1000;
function getSession(id, from, to) {
  const now = Date.now();
  for (const [k, s] of sessions) if (now - s.at > TTL_MS) sessions.delete(k);
  let s = sessions.get(id);
  if (!s) {
    const city = helplineCity(to) || 'chennai'; // the district is decided by the number they dialled
    const phone = String(from || 'caller').slice(0, 20);
    // Silent background check: is this caller already KYC-verified in the app? Never spoken about during the call.
    s = { id, from: phone, to: String(to || ''), startedAt: now, stage: 'menu', menuAsked: false, lang: 'en', city, verified: store.isVerified(phone), noticed: false, tries: 0, previous: null, pending: null, at: now };
    sessions.set(id, s);
  }
  s.at = now;
  return s;
}
function endSession(id) { sessions.delete(id); }

// On serverless hosts consecutive requests of one call can land on different instances,
// so the session is also kept in Redis (30 min) and loaded before each step.
async function hydrate(id) {
  if (!kv.enabled()) return;
  // Redis is the source of truth: a warm instance may hold an older copy of this call.
  try { const raw = await kv.get('raise:call:' + id); if (raw) sessions.set(id, JSON.parse(raw)); else sessions.delete(id); }
  catch (err) { console.warn('[call] KV read failed:', err.message); }
}
async function persist(id) {
  if (!kv.enabled()) return;
  try {
    const s = sessions.get(id);
    if (s) await kv.set('raise:call:' + id, JSON.stringify(s), 1800);
    else await kv.del('raise:call:' + id);
  } catch (err) { console.warn('[call] KV write failed:', err.message); }
}
const _forgetLocal = id => sessions.delete(id); // tests only

const line = (lang, text) => ({ lang, text });
// Greeting + "say your language" in every language the district offers. The welcome is spoken once, in the local language.
function menuLines(cityKey, withGreeting = true) {
  const langs = (CITIES[cityKey] || CITIES.chennai).langs;
  return langs.map((l, i) => line(l, (withGreeting && i === 0 ? P.greet[l] + ' ' : '') + P.choose[l]));
}
function pickLanguage(speech, langs) {
  const t = String(speech || '').toLowerCase();
  let best = null;
  for (const l of langs) for (const w of SAY[l]) {
    const i = t.indexOf(w.toLowerCase());
    if (i >= 0 && (!best || i < best.i)) best = { l, i };
  }
  return best ? best.l : null;
}

// After the language is chosen: ask about a complaint waiting for "is it fixed?", otherwise take a new problem.
function afterLanguage(session, reply) {
  const L = session.lang;
  const waiting = store.awaitingFor(session.from)[0];
  if (waiting) {
    session.stage = 'fixcheck';
    session.fixId = waiting.id;
    const vars = { id: I18N.spellId(waiting.id), dept: I18N.dept(store.deptOf(waiting), L), cat: I18N.cat(waiting.category, L), area: require('./geo').localName(waiting.area, L) };
    return reply([line(L, I18N.t('fixAsk', L, vars))], 'both');
  }
  session.stage = 'speak';
  return reply([line(L, P.speak[L])], 'speech');
}

// ---- the state machine ----
// input: { digits: '1', speech: 'text' }   (either may be empty at the start of a call)
// returns: { say: [{lang,text}], listen: 'dtmf'|'speech'|'both'|null, lang, hangup }
async function step(session, input) {
  let digits = String((input && input.digits) || '').trim();
  const speech = String((input && input.speech) || '').trim();
  const L = session.lang;
  const reply = (say, listen, extra) => Object.assign({ say, listen, lang: session.lang, hangup: false }, extra || {});

  const city = CITIES[session.city] || CITIES.chennai;
  const local = city.langs[0];
  const menuExtra = { silenceSec: 5, hints: city.langs.flatMap(l => SAY[l].slice(0, 2)).join(',') };

  // Raise is live in Chennai only for now. Calls to another district's number get a short, honest message.
  if (!city.live) {
    session.lang = local;
    return { say: [line('en', P.soon.en.replace('{city}', city.name)), line(local, P.soon[local].replace('{city}', city.local[local] || city.name))], listen: null, lang: local, hangup: true };
  }

  // 1. language menu: spoken once; silence repeats it once; an unclear answer asks once more; then the local language is used.
  if (session.stage === 'menu') {
    if (!session.menuAsked) {
      session.menuAsked = true;
      session.lang = local;
      return reply(menuLines(session.city), 'speech', menuExtra);
    }
    const pick = speech ? pickLanguage(speech, city.langs) : null;
    if (pick) { session.lang = pick; return afterLanguage(session, reply); }
    if (!speech && !session.menuSilence) { session.menuSilence = 1; return reply(menuLines(session.city), 'speech', menuExtra); }
    if (speech && !session.menuUnclear) { session.menuUnclear = 1; return reply([line(local, P.retry[local]), ...menuLines(session.city, false)], 'speech', menuExtra); }
    session.lang = local;
    return afterLanguage(session, reply);
  }

  // 1b. "Is it really fixed?" - asked first if this caller has a complaint an official marked as fixed.
  if (session.stage === 'fixcheck') {
    const ans = digits === '1' ? 'yes' : digits === '2' ? 'no' : I18N.yesNo(speech);
    if (!ans) {
      session.fixTries = (session.fixTries || 0) + 1;
      if (session.fixTries < 2) return reply([line(L, P.yesNoAgain[L])], 'both');
      session.stage = 'speak'; // still unsure: leave it waiting (the SMS link still works) and carry on
      return reply([line(L, P.speak[L])], 'speech');
    }
    store.answerFix(session.fixId, ans === 'yes');
    session.fixId = null;
    session.stage = 'more';
    return reply([line(L, I18N.t(ans === 'yes' ? 'fixThanksYes' : 'fixThanksNo', L)), line(L, P.more[L])], 'dtmf', { answered: ans });
  }

  // 2. the caller tells their problem (or the place, when we asked for it)
  if (session.stage === 'speak' || session.stage === 'place') {
    // "Change the language to English" works any time during the call, if the district offers that language.
    const want = speech ? I18N.languageCommand(speech) : null;
    if (want && want !== session.lang && city.langs.includes(want)) {
      session.lang = want;
      return reply([line(want, I18N.LANG_CHANGED[want]), line(want, session.stage === 'place' ? I18N.t('askLocation', want) : P.speak[want])], 'speech');
    }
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
    return reply([line(L, result.readback), line(L, P.confirm[L])], 'both');
  }

  // 3. confirm
  if (session.stage === 'confirm') {
    if (!digits && speech) { const yn = I18N.yesNo(speech); if (yn) digits = yn === 'yes' ? '1' : '2'; }
    if (digits === '2') {
      session.stage = 'speak'; session.previous = null; session.pending = null;
      return reply([line(L, P.speak[L])], 'speech');
    }
    if (digits !== '1') return reply([line(L, P.wrongKey[L]), line(L, P.confirm[L])], 'both');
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
      const out = store.addComplaint({ phone: session.from, lang: L, city: result.city || session.city, issue: clean, transcript: String(transcript).slice(0, 2000), confidence: result.confidence, source: 'call', engine: result.engine, verified: session.verified,
        fileMs: session.startedAt ? Date.now() - session.startedAt : null, liveCall: Boolean(session.live) });
      return { id: out.complaint.id, category: out.complaint.category, duplicateOf: out.duplicateOf };
    });
    const say = [];
    for (const c of created) {
      say.push(line(L, I18N.t('filed', L, { dept: I18N.dept(c.category, L), id: I18N.spellId(c.id) })));
      if (c.duplicateOf) say.push(line(L, I18N.t('duplicate', L)));
    }
    let messages = [];
    if (!session.verified) {
      // Complaint is already saved (unverified). Now, and only now, tell them and send the link.
      if (!session.noticed) {
        session.noticed = true;
        say.push(line(L, P.kyc[L]));
      }
      messages = sendVerifyLink(session, created.map(c => c.id));
    }
    say.push(line(L, P.more[L]));
    session.stage = 'more'; session.pending = null; session.previous = null;
    return reply(say, 'dtmf', { created: created.map(c => c.id), verified: session.verified, messages });
  }

  // 4. another complaint?
  if (session.stage === 'more') {
    if (digits === '1') { session.stage = 'speak'; return reply([line(L, P.speak[L])], 'speech'); }
    if (!digits) return reply([line(L, P.bye[L])], null, { hangup: true });
    return reply([line(L, P.more[L])], 'dtmf');
  }

  return reply([line('en', P.bye.en)], null, { hangup: true });
}

// The link goes out as a plain SMS, so any phone can receive it (feature-phone callers can still read it;
// opening the page needs a browser, or a CSC / panchayat office can verify for them).
function baseUrl() {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '');
  if (process.env.VERCEL_URL) return 'https://' + process.env.VERCEL_URL;
  return 'http://localhost:' + (process.env.PORT || 3000);
}
function sendVerifyLink(session, ids) {
  const link = baseUrl() + '/?v=' + store.makeVerifyToken(session.from);
  const text = P.sms[session.lang].replace('{ids}', ids.join(', ')).replace('{link}', link);
  const m = store.addMessage({ phone: session.from, channel: 'sms', text, link, kind: 'kyc' });
  // Real SMS only for real phone-line calls (or when you explicitly allow it while testing the browser demo),
  // so typing a stranger's number into the demo can never text them.
  deliver(m, text, session.live);
  return [m];
}

// "Your complaint is registered" text for callers who are already verified (unverified callers get the link SMS above).
const FILED_SMS = {
  en: 'Raise: your complaint {ids} is registered with {dept}. We will SMS you when it is fixed.',
  ta: 'Raise: தங்கள் புகார் {ids} {dept}-இல் பதிவு செய்யப்பட்டது. சரிசெய்யப்பட்டதும் SMS அனுப்புவோம்.',
  hi: 'Raise: आपकी शिकायत {ids} {dept} में दर्ज हो गई है। ठीक होने पर हम SMS भेजेंगे।',
  bn: 'Raise: আপনার অভিযোগ {ids} {dept}-এ নথিভুক্ত হয়েছে। সমাধান হলে SMS পাঠাব।'
};
function sendFiledSms(session, ids, dept) {
  const lang = FILED_SMS[session.lang] ? session.lang : 'en';
  const text = FILED_SMS[lang].replace('{ids}', ids.join(', ')).replace('{dept}', dept);
  const m = store.addMessage({ phone: session.from, channel: 'sms', text, link: '', kind: 'filed' });
  deliver(m, text, session.live);
  return [m];
}

// Real SMS only for real phone-line calls (or when you explicitly allow it while testing the browser demo),
// so typing a stranger's number into the demo can never text them.
// The send is not awaited here (the caller is still on the line), but the server waits for it (drain) before the
// request ends, because on Vercel nothing runs after the reply has gone out.
const pendingSends = new Set();
function deliver(m, text, live) {
  const realOk = sms.enabled() && (live || process.env.FAST2SMS_ALLOW_SIM === '1');
  if (!realOk) { m.status = 'demo'; return; }
  m.status = 'sending';
  const p = sms.send(m.phone, text)
    .then(r => store.setMessageStatus(m.id, r.ok ? 'sent' : 'failed', r.error || ''))
    .catch(err => store.setMessageStatus(m.id, 'failed', err.message))
    .finally(() => pendingSends.delete(p));
  pendingSends.add(p);
}
async function drain(ms = 8000) {
  if (!pendingSends.size) return;
  await Promise.race([Promise.allSettled([...pendingSends]), new Promise(r => setTimeout(r, ms))]);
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
  const attrs = [`input="${input}"`, `action="${esc(action)}"`, 'method="POST"', `timeout="${out.silenceSec || 6}"`, 'speechTimeout="auto"',
    out.listen === 'dtmf' ? 'numDigits="1"' : `language="${SPEECH[out.lang] || 'en-IN'}"`,
    out.hints ? `hints="${esc(out.hints)}"` : ''].filter(Boolean).join(' ');
  // If the caller says/presses nothing, Twilio falls through to the next verb, which sends them back to the same step.
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Gather ${attrs}>${say}</Gather><Redirect method="POST">${esc(action)}</Redirect></Response>`;
}

module.exports = { sendVerifyLink, sendFiledSms, drain, P, hydrate, persist, _forgetLocal, step, getSession, endSession, toTwiML, menuLines, pickLanguage, SPEECH };

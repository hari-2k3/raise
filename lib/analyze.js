const { applyRoadOwner } = require('./roads');
// Turns what a citizen said into structured complaint(s).
// Two engines:
//   1. LLM (when LLM_API_KEY is set) - understands any phrasing and any Indian language.
//   2. Rules (always available, no keys) - multilingual keyword matching.
// If the LLM fails for any reason we fall back to rules, so the app never breaks.

const I18N = require('../public/i18n.js');
const { CITIES, findArea, findWard, findLooseLocation, localName } = require('./geo');
const llm = require('./llm');

const CATEGORY_KEYS = ['water', 'roads', 'electricity', 'streetlight', 'drainage', 'garbage', 'pension', 'ration', 'other'];

// strong = clearly this category. weak = only counts if nothing else matched.
const KEYWORDS = {
  water: {
    strong: ['water', 'paani', 'pani', 'drinking water', 'water supply', 'tap water', 'thanni', 'thanneer', 'tanni',
      'पानी', 'जल', 'नल', 'தண்ணீர்', 'தண்ணி', 'குடிநீர்', 'குழாய்', 'জল', 'পানি'],
    weak: []
  },
  roads: {
    strong: ['pothole', 'potholes', 'pallam', 'kuzhi', 'gadda', 'gaddhe', 'broken road', 'damaged road', 'road is broken', 'road broken', 'gaddha',
      'गड्ढा', 'गड्ढे', 'गड्डा', 'टूटी सड़क', 'खराब सड़क', 'सड़क टूटी',
      'பள்ளம்', 'குழி', 'சாலை உடைந்து', 'ரோடு உடைஞ்சு', 'மோசமான சாலை', 'গর্ত', 'ভাঙা রাস্তা', 'খারাপ রাস্তা'],
    weak: ['road', 'roads', 'sadak', 'सड़क', 'सडक', 'रोड', 'சாலை', 'ரோடு', 'ரோட்டுல', 'রাস্তা', 'রাস্তায়']
  },
  electricity: {
    strong: ['electricity', 'power cut', 'karant', 'minsaram', 'powercut', 'no power', 'current illa', 'current cut', 'bijli', 'transformer', 'load shedding', 'voltage',
      'बिजली', 'करंट', 'ट्रांसफार्मर', 'பவர் கட்', 'மின்சாரம்', 'கரண்ட்', 'மின் தடை', 'மின்வெட்டு', 'டிரான்ஸ்பார்மர்',
      'বিদ্যুৎ', 'কারেন্ট', 'লোডশেডিং', 'ট্রান্সফরমার'],
    weak: ['power', 'current', 'light', 'लाइट', 'லைட்', 'লাইট']
  },
  streetlight: {
    strong: ['street light', 'streetlight', 'theru vilakku', 'theruvilakku', 'street lights', 'streetlights', 'street lamp', 'lamp post',
      'स्ट्रीट लाइट', 'स्ट्रीटलाइट', 'खंभे की लाइट', 'தெருவிளக்கு', 'தெரு விளக்கு', 'ஸ்ட்ரீட் லைட்',
      'রাস্তার আলো', 'স্ট্রিট লাইট', 'ল্যাম্প পোস্ট'],
    weak: []
  },
  drainage: {
    strong: ['drainage', 'drain', 'sewage', 'saakkadai', 'sakkadai', 'saakadai', 'kazhivu neer', 'sewer', 'gutter', 'overflowing', 'nali', 'naali',
      'नाली', 'नाला', 'सीवर', 'गटर', 'கழிவுநீர்', 'சாக்கடை', 'டிரைனேஜ்', 'சாக்கட',
      'ড্রেন', 'নর্দমা', 'নিকাশি', 'নালা'],
    weak: []
  },
  garbage: {
    strong: ['garbage', 'waste', 'kooda', 'kachara', 'trash', 'rubbish', 'dustbin', 'kachra', 'kuppai',
      'कचरा', 'कूड़ा', 'कूडा', 'குப்பை', 'আবর্জনা', 'ময়লা', 'জঞ্জাল'],
    weak: []
  },
  pension: {
    strong: ['pension', 'पेंशन', 'पेन्शन', 'ஓய்வூதியம்', 'பென்ஷன்', 'পেনশন', 'ভাতা'],
    weak: []
  },
  ration: {
    strong: ['ration', 'ration card', 'pds', 'राशन', 'ரேஷன்', 'রেশন'],
    weak: []
  }
};

const URGENT_WORDS = ['urgent', 'emergency', 'danger', 'dangerous', 'accident', 'children', 'kids', 'sick', 'hospital', 'fell', 'injured', 'week',
  'खतरा', 'खतरनाक', 'हादसा', 'बच्चे', 'बीमार', 'तुरंत', 'गिर गई', 'गिर गया', 'हफ्ते', 'हफ़्ते', 'हफ्ता', 'सप्ताह', 'तीन दिन', 'चार दिन', 'पांच दिन', 'पाँच दिन',
  'ஆபத்து', 'விபத்து', 'குழந்தை', 'உடம்பு சரியில்லை', 'அவசரம்', 'வாரம்', 'மூணு நாள', 'மூன்று நாள', 'நாலு நாள', 'moonu naal',
  'বিপদ', 'দুর্ঘটনা', 'বাচ্চা', 'অসুস্থ', 'জরুরি', 'সপ্তাহ', 'তিন দিন', 'চার দিন'];

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function contains(text, kw) {
  if (/^[a-z0-9 .]+$/i.test(kw)) return new RegExp('(^|[^a-z])' + escapeRe(kw) + '([^a-z]|$)', 'i').test(text);
  return text.includes(kw);
}

function detectCategories(text) {
  const t = text.toLowerCase();
  const strong = new Set();
  const weak = new Set();
  for (const [cat, kws] of Object.entries(KEYWORDS)) {
    if (kws.strong.some(k => contains(t, k.toLowerCase()))) strong.add(cat);
    else if (kws.weak.some(k => contains(t, k.toLowerCase()))) weak.add(cat);
  }
  // Overlaps: "drain water" is drainage, not water. "street light" is not an electricity outage.
  if (strong.has('drainage')) strong.delete('water');
  if (strong.has('streetlight')) { strong.delete('electricity'); weak.delete('electricity'); }
  if (strong.size > 0) return [...strong];
  if (weak.size > 0) return [[...weak][0]];
  return [];
}

function detectUrgency(text) {
  const t = text.toLowerCase();
  if (URGENT_WORDS.some(w => contains(t, w.toLowerCase()))) return 'high';
  const m = t.match(/(\d+)\s*(days?|din|दिन|நாள்|நாளா|দিন)/);
  if (m && parseInt(m[1], 10) >= 3) return 'high';
  return 'medium';
}

function findLocation(text, cityKey) {
  const area = findArea(text, cityKey);
  const ward = findWard(text);
  if (area) return { city: area.city, area: area.area, ward: ward || area.ward, matched: area.matched };
  if (ward) return { city: cityKey, area: 'Ward ' + ward, ward, matched: null };
  const loose = findLooseLocation(text);
  if (loose) return { city: cityKey, area: loose, ward: null, matched: null };
  return null;
}

function buildSummary(category, location, lang) {
  return I18N.t('summary', lang, { cat: I18N.cat(category, lang), loc: location ? localName(location.area, lang) : '' });
}

function buildReadback(issues, lang) {
  const parts = [];
  if (issues.length > 1) parts.push(I18N.t('twoIssues', lang, { n: issues.length }));
  const stop = lang === 'hi' || lang === 'bn' ? '।' : '.';
  issues.forEach(i => parts.push(i.summary.replace(/[.।]$/, '') + stop));
  parts.push(I18N.t('isCorrect', lang));
  return parts.join(' ');
}

function analyzeWithRules({ text, lang, city, previous }) {
  // Remove place names before looking for categories, so "Boring Road" is not read as a road complaint.
  const stripPlace = (s, loc) => (loc && loc.matched ? s.toLowerCase().split(loc.matched.toLowerCase()).join(' ') : s);

  const ownLoc = findLocation(text, city);
  let cats = detectCategories(stripPlace(text, ownLoc));
  let location = ownLoc;
  let fullText = text;

  if (previous) {
    // A correction or an answer to "which area?": merge with what was said before.
    const prevLoc = findLocation(previous, city);
    const prevCats = detectCategories(stripPlace(previous, prevLoc));
    if (cats.length === 0) cats = prevCats;
    if (!location) location = prevLoc;
    fullText = previous + ' ' + text;
  }

  const words = fullText.trim().split(/\s+/).length;
  if (cats.length === 0) {
    if (words < 4) return { notUnderstood: true, engine: 'rules', fullText };
    cats = ['other'];
  }

  const resolvedCity = location ? location.city : city;
  if (!location) {
    return { needsLocation: true, engine: 'rules', fullText, pendingCategories: cats };
  }

  const urgency = detectUrgency(fullText);
  const issues = cats.map(c => ({
    category: c,
    department: c,
    area: location.area,
    ward: location.ward,
    urgency,
    summary: buildSummary(c, location, lang)
  }));
  return {
    issues,
    city: resolvedCity,
    confidence: cats[0] === 'other' ? 'low' : 'high',
    readback: buildReadback(issues, lang),
    engine: 'rules',
    fullText
  };
}

async function analyzeWithLLM({ text, lang, city, previous }) {
  const cityInfo = CITIES[city];
  const areaList = cityInfo ? cityInfo.areas.map(a => a.ward ? `${a.name} (ward ${a.ward})` : a.name).join(', ') : '';
  const langName = I18N.LANGS[lang] ? I18N.LANGS[lang].label : 'English';
  const system = `You are the intake brain of "Raise", a voice-first civic complaint service in India.
Citizens speak in Hindi, Tamil, Bengali, English or mixed languages (Hinglish, Tanglish). Speech-to-text may contain errors.
Return ONLY JSON with this shape:
{"is_complaint": boolean, "location_missing": boolean, "issues": [{"category": one of ${JSON.stringify(CATEGORY_KEYS)}, "area": string, "ward": number|null, "urgency": "high"|"medium"|"low", "summary": string}]}
Rules:
- One entry in "issues" per distinct problem. If two different problems are mentioned, return two.
- "area": the street, locality or landmark mentioned. Known areas in ${cityInfo ? cityInfo.name : 'this city'}: ${areaList}. Use the known name when it matches.
- If no place is mentioned at all, set location_missing true.
- urgency "high" for safety risk, health risk, children/elderly affected, or problems lasting 3+ days.
- "summary": one short sentence in ${langName}, describing problem and place, simple words, max 15 words.
- If the speech is not a civic complaint (greeting, unrelated), set is_complaint false.`;
  const user = previous
    ? `Earlier the citizen said: "${previous}"\nNow they added or corrected: "${text}"\nCombine both; the newer statement wins on conflicts.`
    : `The citizen said: "${text}"`;

  const out = await llm.chatJSON(system, user);
  const fullText = previous ? previous + ' ' + text : text;
  if (!out || out.is_complaint === false) return { notUnderstood: true, engine: 'llm', fullText };
  if (out.location_missing) return { needsLocation: true, engine: 'llm', fullText };
  const issues = (out.issues || []).filter(i => i && i.category).map(i => {
    const category = CATEGORY_KEYS.includes(i.category) ? i.category : 'other';
    const known = findArea(String(i.area || ''), city);
    return {
      category,
      department: category,
      area: known ? known.area : (i.area || 'Unknown area'),
      ward: known ? known.ward : (Number.isFinite(i.ward) ? i.ward : null),
      urgency: ['high', 'medium', 'low'].includes(i.urgency) ? i.urgency : 'medium',
      summary: i.summary || buildSummary(category, { area: i.area }, lang)
    };
  });
  if (issues.length === 0) return { notUnderstood: true, engine: 'llm', fullText };
  return { issues, city, confidence: 'high', readback: buildReadback(issues, lang), engine: 'llm', fullText };
}

async function analyze(input) {
  const r = await analyzeRaw(input);
  if (r && r.issues) applyRoadOwner(r.issues, { text: input.text, road: input.road, city: input.city });
  return r;
}

async function analyzeRaw(input) {
  const clean = { ...input, text: String(input.text || '').trim().slice(0, 2000) };
  if (!clean.text) return { noSpeech: true };
  if (llm.enabled()) {
    // Clear, common complaints are handled instantly by the tested rules; the AI model handles the rest.
    const quick = analyzeWithRules(clean);
    if (quick.issues && quick.confidence === 'high' && quick.issues.every(i => i.area && i.area !== 'Unknown area')) return quick;
    try {
      return await analyzeWithLLM(clean);
    } catch (err) {
      console.warn('[analyze] LLM failed, using rules:', err.message);
    }
  }
  return analyzeWithRules(clean);
}

module.exports = { analyze, analyzeWithRules, detectCategories, detectUrgency, findLocation, CATEGORY_KEYS };

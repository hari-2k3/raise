// The official's side: issue clusters, the spoken morning brief, and voice Q&A.

const I18N = require('../public/i18n.js');
const { CITIES, localName } = require('./geo');
const { detectCategories } = require('./analyze');
const store = require('./store');
const llm = require('./llm');

const DAY = 24 * 3600 * 1000;

// Group complaints by category + area, with last-24h vs previous-24h trend.
function clusters(city) {
  const now = Date.now();
  const map = new Map();
  for (const c of store.byCity(city)) {
    const key = c.category + '|' + c.area;
    if (!map.has(key)) map.set(key, { category: c.category, area: c.area, ward: c.ward, total: 0, open: 0, high: 0, last24: 0, prev24: 0, ids: [] });
    const g = map.get(key);
    const age = now - Date.parse(c.createdAt);
    g.total++;
    g.ids.push(c.id);
    if (c.status !== 'resolved') g.open++;
    if (c.urgency === 'high' && c.status !== 'resolved') g.high++;
    if (age <= DAY) g.last24++;
    else if (age <= 2 * DAY) g.prev24++;
  }
  return [...map.values()]
    .map(g => ({ ...g, trend: g.prev24 === 0 ? (g.last24 > 0 ? 'new' : 'flat') : Math.round(((g.last24 - g.prev24) / g.prev24) * 100) }))
    .sort((a, b) => b.last24 - a.last24 || b.high - a.high || b.open - a.open);
}

function stats(city) {
  const all = store.byCity(city);
  const now = Date.now();
  return {
    total: all.length,
    open: all.filter(c => c.status !== 'resolved').length,
    high: all.filter(c => c.urgency === 'high' && c.status !== 'resolved').length,
    last24: all.filter(c => now - Date.parse(c.createdAt) <= DAY).length,
    callbacks: store.callbacksByCity(city).length,
    overdue: all.filter(c => store.isOverdue(c, now)).length,
    awaiting: all.filter(c => c.status === 'awaiting_citizen' && !c.duplicateOf).length,
    reopened: all.filter(c => c.reopens > 0 && c.status !== 'resolved').length,
    fromVoice: all.filter(c => c.source !== 'seed').length
  };
}

const TEMPLATES = {
  en: {
    open: 'Good morning. Here is today\'s brief for {city}. {n} new complaints came in over the last 24 hours.',
    none: 'Good morning. There were no new complaints in {city} in the last 24 hours.',
    item: 'Number {i}: {cat} in {area}, {c} {cw}, {trend}.',
    up: 'up {p} percent since yesterday', down: 'down {p} percent since yesterday', same: 'same as yesterday', fresh: 'new today',
    high: '{h} open {hw} high urgency.',
    cb: '{cb} {cbw} waiting for a callback.'
  },
  hi: {
    open: 'नमस्ते। {city} की आज की ब्रीफ़िंग। पिछले 24 घंटों में {n} नई शिकायतें आईं।',
    none: 'नमस्ते। पिछले 24 घंटों में {city} से कोई नई शिकायत नहीं आई।',
    item: 'नंबर {i}: {area} में {cat}, {c} {cw}, {trend}।',
    up: 'कल से {p} प्रतिशत ज़्यादा', down: 'कल से {p} प्रतिशत कम', same: 'कल जितनी ही', fresh: 'आज नई',
    high: '{h} खुली शिकायतें बहुत ज़रूरी हैं।',
    cb: '{cb} लोग कॉलबैक का इंतज़ार कर रहे हैं।'
  },
  ta: {
    open: 'வணக்கம். {city} இன்றைய சுருக்கம். கடந்த 24 மணி நேரத்தில் {n} புதிய புகார்கள் வந்துள்ளன.',
    none: 'வணக்கம். கடந்த 24 மணி நேரத்தில் {city} பகுதியில் புதிய புகார்கள் இல்லை.',
    item: '{i}. {area} பகுதியில் {cat}: {c} புகார், {trend}.',
    up: 'நேற்றை விட {p} சதவீதம் அதிகம்', down: 'நேற்றை விட {p} சதவீதம் குறைவு', same: 'நேற்றைப் போலவே', fresh: 'இன்று புதிது',
    high: '{h} புகார்கள் அவசரமானவை.',
    cb: '{cb} பேர் திரும்ப அழைப்புக்காகக் காத்திருக்கிறார்கள்.'
  },
  bn: {
    open: 'নমস্কার। {city}-এর আজকের সংক্ষিপ্ত বিবরণ। গত ২৪ ঘণ্টায় {n}টি নতুন অভিযোগ এসেছে।',
    none: 'নমস্কার। গত ২৪ ঘণ্টায় {city} থেকে কোনো নতুন অভিযোগ আসেনি।',
    item: '{i}. {area} এলাকায় {cat}: {c}টি অভিযোগ, {trend}।',
    up: 'গতকালের চেয়ে {p} শতাংশ বেশি', down: 'গতকালের চেয়ে {p} শতাংশ কম', same: 'গতকালের মতোই', fresh: 'আজ নতুন',
    high: '{h}টি খোলা অভিযোগ জরুরি।',
    cb: '{cb} জন কলব্যাকের অপেক্ষায়।'
  }
};

const THANKS = { en: 'Thank you.', hi: 'धन्यवाद।', ta: 'நன்றி.', bn: 'ধন্যবাদ।' };
const withThanks = (t, lang) => t.trim() + ' ' + (THANKS[lang] || THANKS.en);

const fill = (s, v) => Object.keys(v).reduce((acc, k) => acc.split('{' + k + '}').join(v[k]), s);

// Display version of the brief: a lead line, one point per issue, then short notes.
function briefPoints(city, lang) {
  const L = TEMPLATES[lang] || TEMPLATES.en;
  const c0 = CITIES[city];
  const cityName = c0 ? ((c0.local && c0.local[lang]) || c0.name) : city;
  const s = stats(city);
  const top = clusters(city).filter(g => g.last24 > 0).slice(0, 3);
  const lead = s.last24 === 0 ? fill(L.none, { city: cityName }) : fill(L.open, { city: cityName, n: s.last24 });
  const items = top.map(g => {
    let trend = L.same;
    if (g.trend === 'new') trend = L.fresh;
    else if (typeof g.trend === 'number' && g.trend > 0) trend = fill(L.up, { p: g.trend });
    else if (typeof g.trend === 'number' && g.trend < 0) trend = fill(L.down, { p: Math.abs(g.trend) });
    const cw = lang === 'hi' ? (g.last24 === 1 ? 'शिकायत' : 'शिकायतें') : lang === 'ta' ? 'புகார்' : lang === 'bn' ? 'টি অভিযোগ' : (g.last24 === 1 ? 'complaint' : 'complaints');
    return { title: I18N.cat(g.category, lang) + ' · ' + localName(g.area, lang), meta: g.last24 + (lang === 'bn' ? '' : ' ') + cw + ' · ' + trend, trend: g.trend };
  });
  const notes = [];
  if (s.high > 0) notes.push({ kind: 'high', text: fill(L.high, { h: s.high, hw: s.high === 1 ? 'complaint is' : 'complaints are' }) });
  if (s.callbacks > 0) notes.push({ kind: 'cb', text: fill(L.cb, { cb: s.callbacks, cbw: s.callbacks === 1 ? 'citizen is' : 'citizens are' }) });
  return { lead, items, notes };
}

// Split AI-written prose into a lead + points for display (speech still uses the full text).
function splitProse(text) {
  const sents = text.split(/(?<=[.!?।])\s+/).map(x => x.trim()).filter(Boolean)
    .map(x => x.replace(/^(number|नंबर|নম্বর|எண்)\s*\d+\s*[:.]\s*/i, '').replace(/^\d+[.)]\s*/, ''));
  const leadN = sents.length > 2 ? 2 : 1;
  return { lead: sents.slice(0, leadN).join(' '), items: sents.slice(leadN).map(t => ({ title: t })), notes: [] };
}

function ruleBrief(city, lang) {
  const L = TEMPLATES[lang] || TEMPLATES.en;
  const c0 = CITIES[city];
  const cityName = c0 ? ((c0.local && c0.local[lang]) || c0.name) : city;
  const s = stats(city);
  const top = clusters(city).filter(g => g.last24 > 0).slice(0, 3);
  const parts = [];
  if (s.last24 === 0) parts.push(fill(L.none, { city: cityName }));
  else parts.push(fill(L.open, { city: cityName, n: s.last24 }));
  top.forEach((g, i) => {
    let trend = L.same;
    if (g.trend === 'new') trend = L.fresh;
    else if (typeof g.trend === 'number' && g.trend > 0) trend = fill(L.up, { p: g.trend });
    else if (typeof g.trend === 'number' && g.trend < 0) trend = fill(L.down, { p: Math.abs(g.trend) });
    const cw = lang === 'hi' ? (g.last24 === 1 ? 'शिकायत' : 'शिकायतें') : (g.last24 === 1 ? 'complaint' : 'complaints');
    parts.push(fill(L.item, { i: i + 1, cat: I18N.cat(g.category, lang), area: localName(g.area, lang), c: g.last24, cw, trend }));
  });
  if (s.high > 0) parts.push(fill(L.high, { h: s.high, hw: s.high === 1 ? 'complaint is' : 'complaints are' }));
  if (s.callbacks > 0) parts.push(fill(L.cb, { cb: s.callbacks, cbw: s.callbacks === 1 ? 'citizen is' : 'citizens are' }));
  return parts.join(' ');
}

function compactData(city) {
  return {
    city: CITIES[city] ? CITIES[city].name : city,
    stats: stats(city),
    clusters: clusters(city).slice(0, 12).map(g => ({ category: g.category, area: g.area, ward: g.ward, open: g.open, high: g.high, last24h: g.last24, prev24h: g.prev24 }))
  };
}

async function buildBrief(city, lang) {
  const fallback = withThanks(ruleBrief(city, lang), lang);
  if (!llm.enabled()) return { text: fallback, engine: 'rules', points: briefPoints(city, lang) };
  try {
    const langName = I18N.LANGS[lang] ? I18N.LANGS[lang].label : 'English';
    const text = await llm.chat(
      `You write a spoken morning brief for a busy Indian government official. Language: ${langName}. Max 120 words. Plain sentences, no lists, no markdown. Start with a greeting. Cover the top 3 issues with area, count and trend, then high-urgency count and pending callbacks. End with one suggested priority action. Do not thank or sign off at the end; the app adds that.`,
      JSON.stringify(compactData(city))
    );
    const clean = text.replace(/[*#_`]/g, '').trim();
    // Screen: the short data points. Voice: the AI's brief. Plus the AI's suggested action as one line.
    const points = briefPoints(city, lang);
    // Drop any thank-you / sign-off the AI added at the end (the app adds its own).
    const sents = clean.split(/(?<=[.!?।])\s+/).filter(Boolean);
    while (sents.length > 1 && /^(thank|thanks|நன்றி|धन्यवाद|शुक्रिया|ধন্যবাদ)/i.test(sents[sents.length - 1].trim())) sents.pop();
    const spoken = sents.join(' ');
    const last = sents.length > 1 ? sents[sents.length - 1].trim() : '';
    if (last && last.length < 260) points.notes.push({ kind: 'ai', text: last });
    return { text: withThanks(spoken, lang), engine: 'llm', points };
  } catch (err) {
    console.warn('[brief] LLM failed, using rules:', err.message);
    return { text: fallback, engine: 'rules', points: briefPoints(city, lang) };
  }
}

// Rule-based answers to questions like "Which wards have pending road complaints?"
function ruleAnswer(city, question) {
  const q = question.toLowerCase();
  const cats = detectCategories(q);
  const cityName = CITIES[city] ? CITIES[city].name : city;
  const area = CITIES[city] && CITIES[city].areas.find(a => a.aliases.some(al => q.includes(al.toLowerCase())));
  let items = store.byCity(city);
  let statusWord = 'open';
  if (/resolved|closed|fixed|solved|हल|தீர்|সমাধান/.test(q)) { items = items.filter(c => c.status === 'resolved'); statusWord = 'resolved'; }
  else if (/progress|working|चल रहा|நடவடிக்கை|কাজ চলছে/.test(q)) { items = items.filter(c => c.status === 'in_progress'); statusWord = 'in progress'; }
  else items = items.filter(c => c.status !== 'resolved');
  if (/urgent|high|serious|ज़रूरी|जरूरी|அவசர|জরুরি/.test(q)) { items = items.filter(c => c.urgency === 'high'); statusWord += ' high-urgency'; }
  if (cats.length) items = items.filter(c => cats.includes(c.category));
  if (area) items = items.filter(c => c.area === area.name);

  const catLabel = cats.length ? cats.map(c => I18N.cat(c, 'en').toLowerCase()).join(' and ') + ' ' : '';
  const where = area ? ' in ' + area.name : ' in ' + cityName;
  if (items.length === 0) return `There are no ${statusWord} ${catLabel}complaints${where} right now.`;

  const byArea = {};
  items.forEach(c => { const k = c.area + (c.ward ? ' (ward ' + c.ward + ')' : ''); byArea[k] = (byArea[k] || 0) + 1; });
  const breakdown = Object.entries(byArea).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `${n} in ${k}`).join(', ');
  return `There ${items.length === 1 ? 'is' : 'are'} ${items.length} ${statusWord} ${catLabel}complaint${items.length === 1 ? '' : 's'}${where}: ${breakdown}.`;
}

async function answerQuestion(city, question, lang) {
  const fallback = ruleAnswer(city, question);
  if (!llm.enabled()) return { text: fallback, engine: 'rules' };
  try {
    const langName = I18N.LANGS[lang] ? I18N.LANGS[lang].label : 'English';
    const items = store.byCity(city).map(c => ({ id: c.id, category: c.category, area: c.area, ward: c.ward, urgency: c.urgency, status: c.status, createdAt: c.createdAt }));
    const text = await llm.chat(
      `You answer a government official's spoken question about citizen complaints. Answer in ${langName}, max 3 short sentences, plain text, only from the data given. Mention numbers and areas.`,
      `Data: ${JSON.stringify(items)}\nQuestion: ${question}`
    );
    return { text: text.replace(/[*#_`]/g, '').trim(), engine: 'llm' };
  } catch (err) {
    console.warn('[ask] LLM failed, using rules:', err.message);
    return { text: fallback, engine: 'rules' };
  }
}

module.exports = { clusters, stats, buildBrief, briefPoints, splitProse, ruleBrief, answerQuestion, ruleAnswer };

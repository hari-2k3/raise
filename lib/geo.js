// Cities, areas and wards used by the prototype.
// Each area has aliases in English, Hindi, Tamil and Bengali script so that
// speech-to-text output in any of these scripts can be matched.
// Ward numbers are illustrative sample data for the demo.

const CITIES = {
  chennai: {
    live: true,                // Raise is fully built for Chennai; the other districts open later
    langs: ['ta', 'en', 'hi'], // languages offered on the phone line, local language first
    helpline: '1800 000 4401', // placeholder; replace with the real number assigned to this district
    name: 'Chennai',
    local: { hi: 'चेन्नई', ta: 'சென்னை', bn: 'চেন্নাই' },
    defaultLang: 'ta',
    areas: [
      { name: 'Anna Nagar', local: { hi: 'अन्ना नगर', ta: 'அண்ணா நகர்', bn: 'আন্না নগর' }, ward: 8, aliases: ['anna nagar', 'annanagar', 'அண்ணா நகர்', 'அண்ணாநகர்', 'अन्ना नगर'] },
      { name: 'T Nagar', local: { hi: 'टी नगर', ta: 'தி நகர்', bn: 'টি নগর' }, ward: 10, aliases: ['t nagar', 't. nagar', 'tnagar', 'thyagaraya nagar', 'தி நகர்', 'டி நகர்', 'தி.நகர்', 'தியாகராய நகர்'] },
      { name: 'Adyar', local: { hi: 'अड्यार', ta: 'அடையாறு', bn: 'আদিয়ার' }, ward: 13, aliases: ['adyar', 'adayar', 'அடையார்', 'அடையாறு', 'அடையாறில்', 'अड्यार'] },
      { name: 'Velachery', local: { hi: 'वेलाचेरी', ta: 'வேளச்சேரி', bn: 'ভেলাচেরি' }, ward: 14, aliases: ['velachery', 'velacheri', 'வேளச்சேரி', 'வேளச்சேரில'] },
      { name: 'Mylapore', local: { hi: 'मायलापुर', ta: 'மயிலாப்பூர்', bn: 'মাইলাপুর' }, ward: 9, aliases: ['mylapore', 'mylapur', 'மயிலாப்பூர்', 'மைலாப்பூர்'] }
    ]
  },
  patna: {
    live: false,
    langs: ['hi', 'en'],
    helpline: '1800 000 6101', // placeholder; replace with the real number assigned to this district
    name: 'Patna',
    local: { hi: 'पटना', ta: 'பாட்னா', bn: 'পাটনা' },
    defaultLang: 'hi',
    areas: [
      { name: 'Kankarbagh', local: { hi: 'कंकड़बाग', ta: 'கங்கர்பாக்', bn: 'কঙ্করবাগ' }, ward: 32, aliases: ['kankarbagh', 'kankar bagh', 'कंकड़बाग', 'कंकरबाग', 'कंकड़ बाग'] },
      { name: 'Boring Road', local: { hi: 'बोरिंग रोड', ta: 'போரிங் ரோடு', bn: 'বোরিং রোড' }, ward: 11, aliases: ['boring road', 'बोरिंग रोड'] },
      { name: 'Rajendra Nagar', local: { hi: 'राजेंद्र नगर', ta: 'ராஜேந்திர நகர்', bn: 'রাজেন্দ্র নগর' }, ward: 37, aliases: ['rajendra nagar', 'राजेंद्र नगर', 'राजेन्द्र नगर'] },
      { name: 'Patliputra', local: { hi: 'पाटलिपुत्र', ta: 'பாடலிபுத்ரா', bn: 'পাটলিপুত্র' }, ward: 22, aliases: ['patliputra', 'pataliputra', 'पाटलिपुत्र'] },
      { name: 'Danapur', local: { hi: 'दानापुर', ta: 'தானாபூர்', bn: 'দানাপুর' }, ward: 5, aliases: ['danapur', 'दानापुर'] }
    ]
  },
  kolkata: {
    live: false,
    langs: ['bn', 'en', 'hi'],
    helpline: '1800 000 3301', // placeholder; replace with the real number assigned to this district
    name: 'Kolkata',
    local: { hi: 'कोलकाता', ta: 'கொல்கத்தா', bn: 'কলকাতা' },
    defaultLang: 'bn',
    areas: [
      { name: 'Salt Lake', local: { hi: 'सॉल्ट लेक', ta: 'சால்ட் லேக்', bn: 'সল্টলেক' }, ward: 31, aliases: ['salt lake', 'saltlake', 'সল্টলেক', 'সল্ট লেক', 'সল্টলেকে'] },
      { name: 'Behala', local: { hi: 'बेहाला', ta: 'பெஹாலா', bn: 'বেহালা' }, ward: 127, aliases: ['behala', 'বেহালা', 'বেহালায়', 'বেহালার'] },
      { name: 'Jadavpur', local: { hi: 'जादवपुर', ta: 'ஜாதவ்பூர்', bn: 'যাদবপুর' }, ward: 102, aliases: ['jadavpur', 'যাদবপুর', 'যাদবপুরে', 'যাদবপুরের'] },
      { name: 'Tollygunge', local: { hi: 'टॉलीगंज', ta: 'டாலிகஞ்ச்', bn: 'টালিগঞ্জ' }, ward: 94, aliases: ['tollygunge', 'tollygunj', 'টালিগঞ্জ', 'টালিগঞ্জে'] },
      { name: 'Dum Dum', local: { hi: 'दमदम', ta: 'டம் டம்', bn: 'দমদম' }, ward: 3, aliases: ['dum dum', 'dumdum', 'দমদম', 'দমদমে'] }
    ]
  }
};

// Chennai: the five featured areas above (used for the demo data) plus every common locality.
const PLACES = require('./chennai_places');
const featured = CITIES.chennai.areas.length;
for (const line of PLACES.trim().split('\n')) {
  const [name, ta, extra] = line.split('|');
  if (CITIES.chennai.areas.some(a => a.name.toLowerCase() === name.toLowerCase())) continue;
  const latin = [name.toLowerCase(), ...(extra ? extra.split(',').map(x => x.trim()) : [])].filter(Boolean);
  const aliases = [...new Set(latin.concat(ta, ...(extra ? extra.split(',').map(x => x.trim()).filter(x => /[^\x00-\x7f]/.test(x)) : [])))];
  CITIES.chennai.areas.push({ name, local: { ta }, ward: null, aliases });
}
CITIES.chennai.featured = featured;

// Which district does a dialled number belong to?
function helplineCity(dialled) {
  const d = String(dialled || '').replace(/\D/g, '');
  if (!d) return null;
  for (const [k, c] of Object.entries(CITIES)) {
    const h = c.helpline.replace(/\D/g, '');
    if (d.endsWith(h) || h.endsWith(d)) return k;
  }
  return null;
}

const WARD_RE = /(ward|वार्ड|வார்டு|ওয়ার্ড)\s*(no\.?|number|नंबर|नम्बर|எண்|নম্বর)?\s*(\d{1,3})/i;

// Words that usually sit next to a place name ("5th street", "गली नंबर 4").
const PLACE_MARKERS = [
  'street', 'road', 'lane', 'nagar', 'colony', 'avenue', 'sector', 'cross', 'main road',
  'गली', 'मोहल्ला', 'मोहल्ले', 'कॉलोनी', 'नगर', 'रोड', 'चौक', 'बस्ती',
  'தெரு', 'தெருவில்', 'தெருவுல', 'ரோடு', 'நகர்', 'காலனி', 'சாலை',
  'রাস্তা', 'পাড়া', 'পাড়ায়', 'লেন', 'গলি', 'গলিতে', 'সেক্টর'
];

// Latin aliases must start at a word edge ("at nagar" is not "t nagar"); Tamil/Hindi/Bengali aliases
// are matched anywhere because those languages glue endings onto the place name (அடையாறில்).
function aliasAt(t, alias) {
  const a = alias.toLowerCase();
  if (!/^[a-z0-9 .'&-]+$/.test(a)) {
    if (t.indexOf(a) >= 0) return true;
    // Tamil names change their ending before a suffix: கோயம்பேடு -> கோயம்பேட்டில், மடிப்பாக்கம் -> மடிப்பாக்கத்தில்.
    const cp = Array.from(a);
    const last = cp[cp.length - 1];
    if (cp.length >= 5 && /[\u0bc1\u0bcd]/.test(last) && /[\u0b80-\u0bff]/.test(a)) return t.indexOf(cp.slice(0, -2).join('')) >= 0;
    return false;
  }
  let i = t.indexOf(a);
  while (i >= 0) {
    const before = i === 0 ? ' ' : t[i - 1];
    const after = i + a.length >= t.length ? ' ' : t[i + a.length];
    if (!/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after)) return true;
    i = t.indexOf(a, i + 1);
  }
  return false;
}

function findArea(text, cityKey) {
  const t = String(text).toLowerCase();
  const order = [cityKey, ...Object.keys(CITIES).filter(k => k !== cityKey && CITIES[k].live)];
  for (const key of order) {
    const city = CITIES[key];
    if (!city) continue;
    // The longest matching name wins, so "Besant Nagar" beats "Nagar" and "Old Washermanpet" beats "Washermanpet".
    let best = null;
    for (const area of city.areas) {
      for (const a of area.aliases) {
        if (aliasAt(t, a) && (!best || a.length > best.matched.length)) best = { city: key, area: area.name, ward: area.ward, matched: a };
      }
    }
    if (best) return best;
  }
  return null;
}

function findWard(text) {
  const m = text.match(WARD_RE);
  return m ? parseInt(m[3], 10) : null;
}

// Best-effort: grab the few words before a place marker, e.g. "Gandhi Nagar gali number 5".
const LOOSE_STOP = new Set(('the a an is are was were be been not no our my this that there here it its in on at near of to for and or but ' +
  'light lights lamp lamps working work broken damaged blocked full big small water garbage drain drainage pothole potholes ' +
  'power current sewage overflowing overflow leaking leak dark since days day weeks week very please').split(' '));
function findLooseLocation(text) {
  const words = text.split(/\s+/).filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    const w = words[i].toLowerCase().replace(/[.,!?।]/g, '');
    if (PLACE_MARKERS.some(m => w === m || w.startsWith(m))) {
      const start = Math.max(0, i - 2);
      const end = Math.min(words.length, i + 3);
      const snippet = words.slice(start, end).join(' ').replace(/[.,!?।]+$/, '');
      // "the street light is not working" names no place: keep the guess only if some real name word is in it.
      // A place name comes right before the marker ("Arcot road", "Anna nagar", "4th street");
      // "on the road, bikes are falling" names no place.
      const prev = i > 0 ? words[i - 1].toLowerCase().replace(/[.,!?।]/g, '') : '';
      const named = prev && !PLACE_MARKERS.some(m => prev === m || prev.startsWith(m)) && !LOOSE_STOP.has(prev) && !/[.,!?।]$/.test(words[i - 1]);
      if (snippet.length >= 3 && named) {
        const parts = words.slice(Math.max(0, i - 2), i + 1);
        while (parts.length > 2 && LOOSE_STOP.has(parts[0].toLowerCase())) parts.shift();
        return parts.join(' ').replace(/[.,!?।]+$/, '');
      }
    }
  }
  return null;
}

// Area name in the citizen's own script, so text-to-speech pronounces it naturally.
function localName(areaName, lang) {
  for (const city of Object.values(CITIES)) {
    const a = city.areas.find(x => x.name === areaName);
    if (a) return (a.local && a.local[lang]) || a.name;
  }
  return areaName;
}

module.exports = { CITIES, helplineCity, findArea, findWard, findLooseLocation, localName };

// Cities, areas and wards used by the prototype.
// Each area has aliases in English, Hindi, Tamil and Bengali script so that
// speech-to-text output in any of these scripts can be matched.
// Ward numbers are illustrative sample data for the demo.

const CITIES = {
  chennai: {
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

function findArea(text, cityKey) {
  const t = text.toLowerCase();
  const order = [cityKey, ...Object.keys(CITIES).filter(k => k !== cityKey)];
  for (const key of order) {
    const city = CITIES[key];
    if (!city) continue;
    for (const area of city.areas) {
      const hit = area.aliases.find(a => t.includes(a.toLowerCase()));
      if (hit) return { city: key, area: area.name, ward: area.ward, matched: hit };
    }
  }
  return null;
}

function findWard(text) {
  const m = text.match(WARD_RE);
  return m ? parseInt(m[3], 10) : null;
}

// Best-effort: grab the few words before a place marker, e.g. "Gandhi Nagar gali number 5".
function findLooseLocation(text) {
  const words = text.split(/\s+/).filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    const w = words[i].toLowerCase().replace(/[.,!?।]/g, '');
    if (PLACE_MARKERS.some(m => w === m || w.startsWith(m))) {
      const start = Math.max(0, i - 2);
      const end = Math.min(words.length, i + 3);
      const snippet = words.slice(start, end).join(' ').replace(/[.,!?।]+$/, '');
      if (snippet.length >= 3) return snippet;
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

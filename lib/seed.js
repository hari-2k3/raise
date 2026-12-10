// 33 sample complaints across Chennai, Patna and Kolkata so the official dashboard
// has real-looking data on first start. All people and numbers are fictional.

const I18N = require('../public/i18n.js');
const { CITIES, localName } = require('./geo');

// [city, lang, area, category, urgency, transcript, hoursAgo, status, phone]
const SAMPLES = [
  ['chennai', 'ta', 'Anna Nagar', 'water', 'high', 'அண்ணா நகர் 5வது தெருவில் மூணு நாளா தண்ணி வரல', 3, 'received', '9840011001'],
  ['chennai', 'ta', 'Anna Nagar', 'water', 'high', 'அண்ணா நகர்ல குடிநீர் வரவே இல்ல, குழந்தைங்க கஷ்டப்படுறாங்க', 6, 'received', '9840011002'],
  ['chennai', 'en', 'Anna Nagar', 'water', 'medium', 'No water supply in Anna Nagar second avenue since yesterday', 10, 'received', '9840011003'],
  ['chennai', 'ta', 'Anna Nagar', 'water', 'medium', 'அண்ணா நகர் பக்கம் தண்ணீர் லாரி வரல', 30, 'received', '9840011004'],
  ['chennai', 'ta', 'Velachery', 'drainage', 'high', 'வேளச்சேரில கழிவுநீர் ரோட்டுல ஓடுது, நாத்தம் தாங்கல', 5, 'received', '9840011005'],
  ['chennai', 'ta', 'Velachery', 'drainage', 'medium', 'வேளச்சேரி மெயின் ரோடு பக்கத்துல கழிவுநீர் தேங்கி நிக்குது', 28, 'received', '9840011006'],
  ['chennai', 'en', 'Adyar', 'roads', 'high', 'Big pothole near Adyar signal, two bikes fell yesterday', 8, 'received', '9840011007'],
  ['chennai', 'ta', 'T Nagar', 'garbage', 'medium', 'தி நகர்ல மூணு நாளா குப்பை எடுக்கல', 14, 'received', '9840011008'],
  ['chennai', 'ta', 'Mylapore', 'streetlight', 'medium', 'மயிலாப்பூர் தெருவிளக்கு ஒரு வாரமா எரியல', 20, 'in_progress', '9840011009'],
  ['chennai', 'en', 'Mylapore', 'pension', 'medium', "My mother's old age pension has not come for two months, Mylapore", 40, 'received', '9840011010'],
  // The complaint loop: marked fixed and waiting for the citizen; reopened by the citizen; forwarded to the right department.
  ['chennai', 'ta', 'T Nagar', 'streetlight', 'medium', 'தி நகர் பஸ் ஸ்டாண்ட் பக்கத்துல தெருவிளக்கு எரியவே இல்லை', 52, 'awaiting_citizen', '9840011011'],
  ['chennai', 'ta', 'Anna Nagar', 'roads', 'high', 'அண்ணா நகர்ல பள்ளத்தை மூடிட்டோம்னு சொன்னாங்க, ஆனா இன்னும் அப்படியே இருக்கு', 60, 'reopened', '9840011012'],
  ['chennai', 'en', 'Adyar', 'drainage', 'high', 'Sewage is flowing into the storm drain near Adyar bridge, the whole street smells', 20, 'forwarded', '9840011013'],

  ['patna', 'hi', 'Kankarbagh', 'water', 'high', 'कंकड़बाग में तीन दिन से पानी नहीं आ रहा है', 2, 'received', '9431022001'],
  ['patna', 'hi', 'Kankarbagh', 'water', 'medium', 'कंकड़बाग गली नंबर 4 में नल से गंदा पानी आ रहा है', 12, 'received', '9431022002'],
  ['patna', 'hi', 'Kankarbagh', 'drainage', 'high', 'कंकड़बाग में नाली जाम है, पानी घर में घुस रहा है', 7, 'received', '9431022003'],
  ['patna', 'hi', 'Boring Road', 'roads', 'high', 'बोरिंग रोड पर बहुत बड़ा गड्ढा है, कल एक स्कूटी गिर गई', 9, 'received', '9431022004'],
  ['patna', 'hi', 'Rajendra Nagar', 'streetlight', 'medium', 'राजेंद्र नगर में स्ट्रीट लाइट एक हफ्ते से खराब है', 22, 'received', '9431022005'],
  ['patna', 'hi', 'Rajendra Nagar', 'garbage', 'medium', 'राजेंद्र नगर में कचरा कोई नहीं उठा रहा', 33, 'received', '9431022006'],
  ['patna', 'hi', 'Patliputra', 'ration', 'medium', 'पाटलिपुत्र की राशन दुकान पर तीन महीने से राशन नहीं मिला', 26, 'received', '9431022007'],
  ['patna', 'hi', 'Danapur', 'electricity', 'high', 'दानापुर में रोज़ छह घंटे बिजली कटती है', 4, 'received', '9431022008'],
  ['patna', 'en', 'Danapur', 'electricity', 'medium', 'Power cut every evening in Danapur, transformer is old', 36, 'in_progress', '9431022009'],
  ['patna', 'hi', 'Kankarbagh', 'water', 'medium', 'कंकड़बाग में पानी की सप्लाई बहुत कम है', 44, 'received', '9431022010'],

  ['kolkata', 'bn', 'Behala', 'water', 'high', 'বেহালায় তিন দিন ধরে জল আসছে না', 3, 'received', '9830033001'],
  ['kolkata', 'bn', 'Behala', 'drainage', 'medium', 'বেহালায় নর্দমা উপচে রাস্তায় জল জমে আছে', 11, 'received', '9830033002'],
  ['kolkata', 'bn', 'Salt Lake', 'garbage', 'medium', 'সল্টলেকে দুদিন ধরে আবর্জনা পড়ে আছে', 15, 'received', '9830033003'],
  ['kolkata', 'bn', 'Jadavpur', 'roads', 'high', 'যাদবপুরে রাস্তায় বড় গর্ত, রাতে খুব বিপদ', 6, 'received', '9830033004'],
  ['kolkata', 'bn', 'Jadavpur', 'streetlight', 'medium', 'যাদবপুরের গলিতে রাস্তার আলো জ্বলছে না', 25, 'received', '9830033005'],
  ['kolkata', 'bn', 'Tollygunge', 'electricity', 'medium', 'টালিগঞ্জে বারবার লোডশেডিং হচ্ছে', 18, 'received', '9830033006'],
  ['kolkata', 'en', 'Dum Dum', 'pension', 'medium', 'Widow pension not received for three months, Dum Dum', 38, 'received', '9830033007'],
  ['kolkata', 'bn', 'Dum Dum', 'ration', 'medium', 'দমদমে রেশন দোকান বন্ধ থাকে', 29, 'received', '9830033008'],
  ['kolkata', 'bn', 'Behala', 'water', 'medium', 'বেহালার জলে খুব ময়লা আসছে', 32, 'in_progress', '9830033009'],
  ['kolkata', 'en', 'Salt Lake', 'drainage', 'medium', 'Sewage overflowing near Salt Lake sector 5', 46, 'resolved', '9830033010']
];

function buildSeed() {
  const now = Date.now();
  const complaints = [];
  let counter = 1000;
  // Oldest first so IDs grow with time.
  const ordered = [...SAMPLES].sort((a, b) => b[6] - a[6]);
  for (const [city, lang, areaName, category, urgency, transcript, hoursAgo, status, phone] of ordered) {
    const area = CITIES[city].areas.find(a => a.name === areaName);
    const createdAt = new Date(now - hoursAgo * 3600 * 1000).toISOString();
    const id = 'RA-' + ++counter;
    const updates = [{ status: 'received', at: createdAt, message: I18N.t('update_received', lang, { id, dept: I18N.dept(category, lang), note: '' }) }];
    if (status === 'in_progress' || status === 'resolved') {
      updates.push({ status: 'in_progress', at: new Date(now - (hoursAgo - 2) * 3600 * 1000).toISOString(), message: I18N.t('update_in_progress', lang, { id, note: '' }) });
    }
    if (status === 'resolved') {
      updates.push({ status: 'resolved', at: new Date(now - (hoursAgo - 6) * 3600 * 1000).toISOString(), message: I18N.t('update_resolved', lang, { id, note: '' }) });
    }
    const h = n => new Date(now - n * 3600 * 1000).toISOString();
    const extra = { level: 0, forwards: 0, reopens: 0 };
    let department = category;
    let finalStatus = status;
    if (status === 'awaiting_citizen' || status === 'reopened') {
      updates.push({ status: 'in_progress', at: h(hoursAgo - 4), message: I18N.t('update_in_progress', lang, { id, note: '' }) });
      updates.push({ status: 'awaiting_citizen', at: h(status === 'reopened' ? 30 : 5), kind: 'update_awaiting_citizen', message: I18N.t('update_awaiting_citizen', lang, { id, dept: I18N.dept(category, lang), note: '' }) });
      extra.fixAskedAt = h(status === 'reopened' ? 30 : 5);
      if (status === 'awaiting_citizen') extra.fixToken = 'demo' + id.replace(/\D/g, '');
    }
    if (status === 'reopened') {
      finalStatus = 'in_progress';
      Object.assign(extra, { level: 1, reopens: 1, dueAt: h(-40), fixAskedAt: undefined });
      updates.push({ status: 'in_progress', at: h(28), kind: 'update_reopened', message: I18N.t('update_reopened', lang, { id, level: I18N.level(1, lang) }) });
    }
    if (status === 'forwarded') {
      finalStatus = 'received';
      department = 'water';
      Object.assign(extra, { forwards: 1, forwardHistory: [{ from: 'drainage', to: 'water', at: h(hoursAgo - 1), note: 'Sewer line belongs to Metro Water' }] });
      updates.push({ status: 'received', at: h(hoursAgo - 1), kind: 'update_forwarded', message: I18N.t('update_forwarded', lang, { id, dept: I18N.dept('water', lang) }) });
    }
    complaints.push(Object.assign({
      id, phone, lang, city, area: area.name, ward: area.ward, category, department, urgency,
      transcript, summary: I18N.t('summary', lang, { cat: I18N.cat(category, lang), loc: localName(area.name, lang) }),
      confidence: 'high', source: 'app', engine: 'seed', status: finalStatus, duplicateOf: null, supporters: 0,
      createdAt, updates
    }, extra));
  }
  const callbacks = [
    { id: 'CB-1', phone: '9431022099', lang: 'hi', city: 'patna', transcript: 'वो जो... उधर वाला...', createdAt: new Date(now - 5 * 3600 * 1000).toISOString(), done: false },
    { id: 'CB-2', phone: '9840011099', lang: 'ta', city: 'chennai', transcript: '(unclear audio)', createdAt: new Date(now - 9 * 3600 * 1000).toISOString(), done: false }
  ];
  return { counter, complaints, callbacks, callbackCounter: 2 };
}

module.exports = { buildSeed };

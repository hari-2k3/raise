'use strict';
// Who maintains a road in Chennai? Not every road belongs to the Corporation.
// Only roads whose owner is confirmed from public sources are listed; everything else goes to the
// Greater Chennai Corporation (it maintains interior roads and ~422 km of bus-route roads).
// Officials can always forward a complaint if the owner turns out to be different.
//   - Rajiv Gandhi Salai (OMR): Tamil Nadu Road Development Company (TNRDC)
//   - GST Road (NH 32) and the Koyambedu–Poonamallee stretch of the old NH 4: NHAI
//   - Anna Salai, Madipakkam Main Road: State Highways Department
// Check this list against the current Highways/GCC road lists before a real rollout: roads change hands.

const RULES = [
  { dept: 'roads_tnrdc', road: 'Rajiv Gandhi Salai (OMR)', words: ['rajiv gandhi salai', 'old mahabalipuram road', 'omr', 'it corridor', 'it expressway', 'ராஜீவ் காந்தி சாலை', 'ஓஎம்ஆர்', 'ஓ.எம்.ஆர்', 'பழைய மகாபலிபுரம் சாலை'] },
  { dept: 'roads_nhai', road: 'GST Road (NH 32)', words: ['gst road', 'g.s.t road', 'grand southern trunk', 'ஜிஎஸ்டி சாலை', 'ஜி.எஸ்.டி', 'ஜிஎஸ்டி ரோடு'] },
  { dept: 'roads_nhai', road: 'Poonamallee High Road (Koyambedu–Poonamallee, NH)', words: ['poonamallee high road', 'poonamallee highway', 'பூந்தமல்லி நெடுஞ்சாலை', 'பூந்தமல்லி ஹை ரோடு'], areas: ['koyambedu', 'maduravoyal', 'vanagaram', 'velappanchavadi', 'poonamallee', 'கோயம்பேடு', 'மதுரவாயல்', 'வானகரம்', 'வேலப்பன்சாவடி', 'பூந்தமல்லி'] },
  { dept: 'roads_hwy', road: 'Anna Salai', words: ['anna salai', 'mount road', 'அண்ணா சாலை', 'மவுண்ட் ரோடு'] },
  { dept: 'roads_hwy', road: 'Madipakkam Main Road', words: ['madipakkam main road', 'மடிப்பாக்கம் மெயின் ரோடு', 'மடிப்பாக்கம் பிரதான சாலை'] }
];

const norm = s => String(s || '').toLowerCase().replace(/[.,]/g, ' ').replace(/\s+/g, ' ');
const hasWord = (hay, w) => { const x = norm(w); return /[a-z]/.test(x) ? new RegExp('(^|[^a-z])' + x.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&') + '([^a-z]|$)').test(hay) : hay.includes(x); };

// text: what the citizen said; road: road name from their location (if shared); area: matched area
function roadOwner({ text, road, area, city }) {
  if (city && city !== 'chennai') return null;
  const hay = ' ' + norm([text, road].filter(Boolean).join(' ')) + ' ';
  for (const r of RULES) {
    const hit = r.words.find(w => hasWord(hay, w));
    if (!hit) continue;
    if (r.areas) {
      let rest = hay; for (const w of r.words) rest = rest.split(norm(w)).join(' ');
      if (!r.areas.some(a => rest.includes(norm(a)) || norm(area).includes(norm(a)))) continue;
    }
    return { dept: r.dept, road: r.road, matched: hit, from: road && r.words.some(w => hasWord(' ' + norm(road) + ' ', w)) ? 'location' : 'words' };
  }
  return { dept: 'roads_gcc', road: road || null, matched: null, from: 'default' };
}

// Apply to analysed issues: road complaints in Chennai get the right owner.
function applyRoadOwner(issues, ctx) {
  for (const i of issues || []) {
    if (i.category !== 'roads') continue;
    const o = roadOwner({ ...ctx, area: i.area });
    if (!o) continue;
    i.department = o.dept;
    i.roadOwner = o;
  }
  return issues;
}

module.exports = { roadOwner, applyRoadOwner, RULES };

'use strict';
// Approximate location -> area + road name (reverse geocoding with OpenStreetMap Nominatim).
// We only ever keep a rounded position (~100 m), never the exact spot.
const { findArea } = require('./geo');

const round = n => Math.round(Number(n) * 1000) / 1000; // 3 decimals ≈ 110 m

async function reverse(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&addressdetails=1&accept-language=en&lat=${lat}&lon=${lng}`;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'Raise civic complaint app (hackathon demo; contact via raise-your-voice-demo.vercel.app)' } });
    if (!r.ok) return null;
    return await r.json();
  } catch (_) { return null; } finally { clearTimeout(timer); }
}

async function locate({ lat, lng, accuracy, city }) {
  const la = round(lat), ln = round(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln) || Math.abs(la) > 90 || Math.abs(ln) > 180) return { ok: false };
  const acc = Math.max(110, Math.min(5000, Math.round(Number(accuracy) || 0)));
  const j = await reverse(la, ln);
  const a = (j && j.address) || {};
  const road = a.road || a.pedestrian || null;
  const candidates = [a.neighbourhood, a.suburb, a.quarter, a.city_district, a.residential, a.village, a.town].filter(Boolean);
  let area = null;
  for (const c of candidates) { const m = findArea(c, city || 'chennai'); if (m) { area = m.area; break; } }
  return { ok: true, lat: la, lng: ln, accuracy: acc, road, area: area || candidates[0] || null, areaMatched: Boolean(area), place: candidates[0] || null };
}

module.exports = { locate, round };

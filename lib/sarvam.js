// Optional Sarvam AI connector for Indian-language speech-to-text and text-to-speech.
// Disabled when SARVAM_API_KEY is not set; the browser's built-in voice is used instead.

const BASE = (process.env.SARVAM_BASE_URL || 'https://api.sarvam.ai').replace(/\/$/, '');
const STT_MODEL = process.env.SARVAM_STT_MODEL || 'saaras:v4';
const TTS_MODEL = process.env.SARVAM_TTS_MODEL || 'bulbul:v3';
const TTS_SPEAKER = process.env.SARVAM_TTS_SPEAKER || 'priya';
const LANG_CODES = { en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN', bn: 'bn-IN' };

const enabled = () => Boolean(process.env.SARVAM_API_KEY);

async function speechToText(buffer, mimeType, lang, keyterms, translate = false) {
  if (!enabled()) throw new Error('SARVAM_API_KEY not set');
  const type = (mimeType || 'audio/webm').split(';')[0];
  const ext = type.includes('ogg') ? 'ogg' : type.includes('mp4') ? 'm4a' : type.includes('wav') ? 'wav' : type.includes('mpeg') ? 'mp3' : 'webm';
  const form = new FormData();
  form.append('file', new Blob([buffer], { type }), 'speech.' + ext);
  form.append('model', STT_MODEL);
  // "unknown" lets Sarvam detect the language itself - handles people who switch languages.
  form.append('language_code', process.env.SARVAM_AUTODETECT === 'false' ? (LANG_CODES[lang] || 'unknown') : 'unknown');
  // Other Indian languages: Sarvam translates speech straight to English, which the rule engine understands.
  if (translate && STT_MODEL.startsWith('saaras')) form.append('mode', 'translate');
  // Place names help the model spell local areas correctly (saaras:v4 supports up to 50 key terms).
  if (keyterms && keyterms.length && STT_MODEL.startsWith('saaras:v4')) form.append('keyterms', JSON.stringify(keyterms.slice(0, 50)));
  const res = await fetch(BASE + '/speech-to-text', {
    method: 'POST',
    headers: { 'api-subscription-key': process.env.SARVAM_API_KEY },
    body: form,
    signal: AbortSignal.timeout(30000)
  });
  if (!res.ok) throw new Error('Sarvam STT HTTP ' + res.status + ': ' + (await res.text()).slice(0, 200));
  const data = await res.json();
  return { transcript: data.transcript || '', language: data.language_code || null };
}

// Sarvam limits text length per request, so long texts (like the daily brief) are split by sentence.
function chunk(text, max = 450) {
  const sentences = text.match(/[^.!?।]+[.!?।]*/g) || [text];
  const out = [];
  let cur = '';
  for (const s of sentences) {
    if ((cur + s).length > max && cur) { out.push(cur.trim()); cur = ''; }
    cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

async function textToSpeech(text, lang, pace = 1, speechCode = null) {
  if (!enabled()) throw new Error('SARVAM_API_KEY not set');
  const audios = [];
  for (const part of chunk(text)) {
    const res = await fetch(BASE + '/text-to-speech', {
      method: 'POST',
      headers: { 'api-subscription-key': process.env.SARVAM_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: part, language_code: speechCode || LANG_CODES[lang] || 'en-IN', model: TTS_MODEL, speaker: TTS_SPEAKER, pace: Math.round(0.95 * pace * 100) / 100, enable_preprocessing: true }),
      signal: AbortSignal.timeout(30000)
    });
    if (!res.ok) throw new Error('Sarvam TTS HTTP ' + res.status + ': ' + (await res.text()).slice(0, 200));
    const data = await res.json();
    if (data.audios && data.audios[0]) audios.push(data.audios[0]);
  }
  return audios;
}

module.exports = { enabled, speechToText, textToSpeech, chunk };

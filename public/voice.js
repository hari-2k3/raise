// Voice layer used by both pages.
// Listening: Sarvam AI (server, when key is set) -> browser speech recognition -> "unsupported".
// Speaking:  Sarvam AI text-to-speech (when key is set) -> browser speech synthesis.
const Voice = (() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let cfg = { stt: 'browser', tts: 'browser' };
  let current = null; // the active listening session
  let audioEl = null;
  let rate = 1;
  function setRate(r) { rate = r; }
  function buzz(pattern) { try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (_) {} }

  let speechOverride = null; // e.g. 'te-IN' when a Google-translated language is picked
  function setSpeechLang(code) { speechOverride = code; }
  const speechLang = lang => speechOverride || (I18N.LANGS[lang] || I18N.LANGS.en).speech;

  function init(config) { cfg = Object.assign(cfg, config || {}); }

  function canListen() {
    return Boolean(SR) || (cfg.stt === 'sarvam' && navigator.mediaDevices && window.MediaRecorder);
  }

  // ---------- Listening with the browser's built-in recognizer ----------
  function listenBrowser(lang, opts) {
    return new Promise(resolve => {
      if (!SR) return resolve({ error: 'unsupported' });
      const rec = new SR();
      rec.lang = speechLang(lang);
      rec.interimResults = true;
      rec.continuous = true;
      rec.maxAlternatives = 1;
      let finalText = '', interim = '', conf = null, done = false, heardSomething = false;
      let silenceTimer = null;
      const maxTimer = setTimeout(() => stop(), opts.maxMs || 60000);
      const noSpeechTimer = setTimeout(() => { if (!heardSomething) stop(); }, opts.noSpeechMs || 8000);

      function stop() { try { rec.stop(); } catch (_) { finish(); } }
      function finish(extra) {
        if (done) return;
        done = true;
        clearTimeout(maxTimer); clearTimeout(noSpeechTimer); clearTimeout(silenceTimer);
        current = null;
        const transcript = (finalText + ' ' + interim).replace(/\s+/g, ' ').trim();
        resolve(Object.assign({ transcript, confidence: conf, engine: 'browser' }, extra || {}));
      }

      rec.onresult = e => {
        heardSomething = true;
        interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) {
            finalText += ' ' + r[0].transcript;
            if (typeof r[0].confidence === 'number' && r[0].confidence > 0) conf = conf === null ? r[0].confidence : Math.min(conf, r[0].confidence);
          } else interim += r[0].transcript;
        }
        if (opts.onPartial) opts.onPartial((finalText + ' ' + interim).trim());
        clearTimeout(silenceTimer);
        // Stop after the person pauses. Short answers ("yes"/"no") stop sooner.
        silenceTimer = setTimeout(stop, opts.short ? 900 : 2200);
      };
      rec.onerror = e => {
        if (e.error === 'no-speech') finish({ error: 'no-speech' });
        else if (e.error === 'not-allowed' || e.error === 'service-not-allowed') finish({ error: 'mic-blocked' });
        else if (e.error === 'aborted') finish({ aborted: true });
        else finish({ error: e.error || 'unknown' });
      };
      rec.onend = () => finish();
      current = { stop, abort: () => { try { rec.abort(); } catch (_) {} finish({ aborted: true }); } };
      try {
        rec.start();
        buzz(60);
        if (opts.onStart) opts.onStart();
      } catch (_) {
        finish({ error: 'start-failed' });
      }
    });
  }

  // ---------- Listening by recording audio and sending it to Sarvam ----------
  async function listenSarvam(lang, opts) {
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (_) { return { error: 'mic-blocked' }; }

    return new Promise(resolve => {
      const mr = new MediaRecorder(stream);
      const chunks = [];
      let aborted = false, heard = false, lastLoud = Date.now(), raf = null;
      const started = Date.now();
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Uint8Array(analyser.fftSize);

      // Simple voice-activity detection: stop after a pause, or if nobody speaks.
      function watch() {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / buf.length);
        const now = Date.now();
        if (rms > 0.04) { heard = true; lastLoud = now; }
        if (opts.onLevel) opts.onLevel(rms);
        const pause = opts.short ? 1000 : 2000;
        if ((heard && now - lastLoud > pause) || (!heard && now - started > (opts.noSpeechMs || 8000)) || now - started > (opts.maxMs || 60000)) {
          if (mr.state !== 'inactive') mr.stop();
          return;
        }
        raf = requestAnimationFrame(watch);
      }

      mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach(t => t.stop());
        try { ctx.close(); } catch (_) {}
        current = null;
        if (aborted) return resolve({ aborted: true });
        if (!heard) return resolve({ transcript: '', error: 'no-speech' });
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        try {
          const r = await fetch('/api/transcribe?lang=' + lang + '&city=' + encodeURIComponent(opts.city || '') + (speechOverride ? '&translate=1' : ''), { method: 'POST', headers: { 'Content-Type': blob.type }, body: blob });
          const j = await r.json();
          if (!r.ok) throw new Error(j.error || 'stt failed');
          resolve({ transcript: (j.transcript || '').trim(), language: j.language, engine: 'sarvam' });
        } catch (err) {
          console.warn('Sarvam STT failed, switching to browser recognition', err);
          if (SR) cfg.stt = 'browser';
          resolve({ error: 'server-stt-failed' });
        }
      };
      current = {
        stop: () => { if (mr.state !== 'inactive') mr.stop(); },
        abort: () => { aborted = true; if (mr.state !== 'inactive') mr.stop(); }
      };
      mr.start();
      buzz(60);
      if (opts.onStart) opts.onStart();
      watch();
    });
  }

  async function listen(lang, opts = {}) {
    hush();
    if (current) current.abort();
    if (cfg.stt === 'sarvam' && navigator.mediaDevices && window.MediaRecorder) return listenSarvam(lang, opts);
    return listenBrowser(lang, opts);
  }

  function stop() { if (current) current.stop(); }
  function abort() { if (current) current.abort(); }
  const isListening = () => Boolean(current);

  // ---------- Speaking ----------
  function hush() {
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (_) {}
    if (audioEl) { audioEl.pause(); audioEl = null; }
  }

  // Prefer natural voices (Google / Enhanced / Premium) over robotic ones.
  function pickVoice(lang) {
    const voices = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    const code = speechLang(lang).toLowerCase();
    if (speechOverride) lang = speechOverride.split('-')[0];
    const matches = voices.filter(v => v.lang && (v.lang.replace('_', '-').toLowerCase() === code || v.lang.toLowerCase().startsWith(lang + '-') || v.lang.toLowerCase() === lang));
    const score = v => (/google/i.test(v.name) ? 3 : 0) + (/enhanced|premium|natural/i.test(v.name) ? 2 : 0) + (v.lang.replace('_', '-').toLowerCase() === code ? 1 : 0);
    return matches.sort((a, b) => score(b) - score(a))[0] || null;
  }
  const hasVoice = lang => Boolean(pickVoice(lang));

  function speakBrowser(text, lang) {
    return new Promise(resolve => {
      if (!window.speechSynthesis) return resolve();
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = speechLang(lang);
      const v = pickVoice(lang);
      if (!v && (lang !== 'en' || speechOverride)) { console.warn('No ' + lang + ' voice installed in this browser; showing text only.'); return resolve(); }
      if (v) u.voice = v;
      u.rate = 0.95 * rate;
      let finished = false;
      const done = () => { if (!finished) { finished = true; resolve(); } };
      u.onend = done;
      u.onerror = done;
      setTimeout(done, Math.min(45000, 2500 + text.length * 85)); // safety net if onend never fires
      speechSynthesis.speak(u);
    });
  }

  function playClip(b64) {
    return new Promise(resolve => {
      audioEl = new Audio('data:audio/wav;base64,' + b64);
      audioEl.onended = resolve;
      audioEl.onerror = resolve;
      audioEl.play().catch(resolve);
    });
  }

  let onSpeak = null;
  function onSpeaking(fn) { onSpeak = fn; }
  async function speak(text, lang) {
    if (!text) return;
    hush();
    if (onSpeak) onSpeak(true);
    try { return await speakInner(text, lang); } finally { if (onSpeak) onSpeak(false); }
  }
  async function speakInner(text, lang) {
    if (cfg.tts === 'sarvam') {
      try {
        const r = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, lang, pace: rate, speech: speechOverride || undefined }) });
        const j = await r.json();
        if (r.ok && j.audios && j.audios.length) {
          for (const clip of j.audios) await playClip(clip);
          return;
        }
      } catch (err) { console.warn('Sarvam TTS failed, using browser voice', err); }
    }
    return speakBrowser(text, lang);
  }

  if (window.speechSynthesis) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }

  return { init, listen, stop, abort, speak, hush, onSpeaking, canListen, isListening, setRate, buzz, setSpeechLang, hasVoice: lang => cfg.tts === 'sarvam' || hasVoice(lang) };
})();

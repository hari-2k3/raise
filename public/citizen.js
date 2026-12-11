// Citizen app: speak -> understand -> read back -> confirm -> file -> hear updates.
(() => {
  const $ = id => document.getElementById(id);
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} }
  };

  const S = {
    lang: store.get('raise.lang') || 'ta',
    city: 'chennai',
    phone: store.get('raise.phone') || '',
    stage: 'idle',      // idle | listening | thinking | location | confirm | change | done
    text: '',           // everything the citizen has said for the current complaint
    analysis: null,
    photo: null,        // optional photo (data URL) for the current complaint
    fails: 0,
    flow: 0,            // increases on every new action so stale async results are ignored
    config: null,
    xlang: null         // extra language shown through Google Translate (e.g. 'te')
  };

  const t = (k, v) => I18N.t(k, S.lang, v);

  // ---------- Small helpers ----------
  const show = (id, on) => $(id).classList.toggle('hidden', !on);
  function setStatus(text) { $('status').textContent = text; }
  function setHeard(text) {
    $('heard').textContent = text ? '“' + text + '”' : '';
    show('heard', Boolean(text));
  }
  let speaking = false;
  function updateStop() { show('stopBtn', $('mic').dataset.state === 'listening' || speaking); }
  function micState(state) { $('mic').dataset.state = state; updateStop(); }
  // Stop button: cancels listening (nothing is sent) and stops any voice that is playing.
  function stopAll() {
    S.flow++;
    Voice.abort();
    Voice.hush();
    speaking = false;
    if (S.stage === 'listening' || S.stage === 'thinking') { S.stage = 'idle'; setHeard(''); }
    micState('idle');
    setStatus(S.stage === 'confirm' ? t('confirmPrompt') : t('tapToSpeak'));
  }

  async function api(path, body) {
    const r = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Request failed');
    return j;
  }

  // In a Google-translated language, wait for the page text to be translated, then speak the translated text.
  async function speakEl(el, fallback) {
    if (S.xlang) {
      await new Promise(r => setTimeout(r, 900));
      const txt = (el.innerText || '').trim();
      if (txt) return Voice.speak(txt, S.lang);
    }
    return Voice.speak(fallback, S.lang);
  }
  async function say(text) {
    setStatus(text);
    await speakEl($('status'), text);
  }

  // ---------- More languages via Google Translate ----------
  function setGoogleCookie(code) {
    const v = code ? '/en/' + code : '';
    const exp = code ? '' : ';expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = 'googtrans=' + v + ';path=/' + exp;
    document.cookie = 'googtrans=' + v + ';path=/;domain=' + location.hostname + exp;
  }
  function chooseExtraLang(code) {
    store.set('raise.xlang', code || '');
    setGoogleCookie(code);
    location.reload();
  }
  function initExtraLang() {
    const code = store.get('raise.xlang');
    if (!code) return;
    S.xlang = code;
    S.lang = 'en'; // translate from the English version of the page
    renderLangs();
    setGoogleCookie(code);
    Voice.setSpeechLang((code === 'mni-Mtei' ? 'mni' : code) + '-IN');
    window.raiseGT = () => {
      try { new google.translate.TranslateElement({ pageLanguage: 'en', autoDisplay: false }, 'google_translate_element'); } catch (_) {}
    };
    const sc = document.createElement('script');
    sc.src = 'https://translate.google.com/translate_a/element.js?cb=raiseGT';
    sc.onerror = () => setStatus('Translation needs internet. Showing English.');
    document.body.appendChild(sc);
  }

  function phone() { return S.user ? S.user.id : 'guest'; }

  // ---------- Language + city ----------
  const EXTRA_LANGS = [['te', 'తెలుగు'], ['kn', 'ಕನ್ನಡ'], ['ml', 'മലയാളം'], ['mr', 'मराठी'], ['gu', 'ગુજરાતી'], ['pa', 'ਪੰਜਾਬੀ'], ['or', 'ଓଡ଼ିଆ'], ['as', 'অসমীয়া'],
    ['ur', 'اردو'], ['ne', 'नेपाली'], ['mai', 'मैथिली'], ['gom', 'कोंकणी'], ['sd', 'سنڌي'], ['sa', 'संस्कृतम्'], ['doi', 'डोगरी'], ['mni-Mtei', 'ꯃꯤꯇꯩꯂꯣꯟ']];
  function renderLangs() {
    const sel = $('langSelect');
    if (!sel.options.length) {
      Object.entries(I18N.LANGS).forEach(([code, info]) => sel.add(new Option(info.label, code)));
      const g = document.createElement('optgroup');
      g.label = 'More · Google Translate';
      EXTRA_LANGS.forEach(([code, label]) => g.appendChild(new Option(label, 'x:' + code)));
      sel.appendChild(g);
      sel.onchange = () => {
        const v = sel.value;
        if (v.startsWith('x:')) return chooseExtraLang(v.slice(2));
        if (S.xlang) { store.set('raise.lang', v); return chooseExtraLang(''); }
        setLang(v);
      };
    }
    sel.value = S.xlang ? 'x:' + S.xlang : S.lang;
  }

  function setLang(code) {
    if (!I18N.LANGS[code]) return;
    S.lang = code;
    store.set('raise.lang', code);
    document.documentElement.lang = code;
    renderLangs();
    $('tagline').textContent = t('tagline');
    document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
    if (S.stage === 'idle') setStatus(t('tapToSpeak'));
    if (S.user) $('hello').textContent = t('hello', { name: S.user.name });
    renderMine();
  }

  function renderCities() {
    const sel = $('city');
    sel.innerHTML = '';
    Object.entries(S.config.cities).forEach(([key, c]) => {
      const o = document.createElement('option');
      o.value = key;
      o.textContent = c.live ? c.name : c.name + ' · ' + (S.lang === 'ta' ? 'விரைவில்' : S.lang === 'hi' ? 'जल्द' : S.lang === 'bn' ? 'শীঘ্রই' : 'coming soon');
      if (key === S.city) o.selected = true;
      sel.appendChild(o);
    });
    // Only Chennai is built out for now; picking another city shows a friendly message and stays on Chennai.
    sel.onchange = () => {
      const c = S.config.cities[sel.value];
      if (c && !c.live) { toast(t('comingSoon', { city: c.name })); sel.value = S.city; return; }
      S.city = sel.value; store.set('raise.city', S.city);
    };
  }

  // ---------- Main flow ----------
  function resetFlow() {
    S.flow++;
    S.stage = 'idle';
    S.text = '';
    S.analysis = null;
    S.flowStart = null; // pilot number: time from first tap to filed
    setPhoto(null);
    Voice.abort();
    Voice.hush();
    ['readback', 'done', 'callback'].forEach(id => show(id, false));
    setHeard('');
    micState('idle');
    setStatus(t('tapToSpeak'));
  }

  let welcomed = false;
  async function onMic() {
    if (A.readaloud && !welcomed && S.stage === 'idle') { welcomed = true; await say(t('welcome')); }
    if (Voice.isListening()) { Voice.stop(); return; } // tap again to finish speaking
    if (S.stage === 'done' || S.stage === 'confirm' || S.stage === 'idle') resetFlow();
    const purpose = S.stage === 'location' ? 'location' : S.stage === 'change' ? 'change' : 'complaint';
    if (!S.flowStart) S.flowStart = Date.now();
    await listenFor(purpose);
  }

  async function listenFor(purpose) {
    if (!Voice.canListen()) { showTyping(t('noVoiceSupport')); return; }
    const flow = ++S.flow;
    S.stage = purpose === 'complaint' ? 'listening' : purpose;
    micState('listening');
    setStatus(t('listening'));
    const r = await Voice.listen(S.lang, {
      maxMs: 60000,
      city: S.city,
      onPartial: txt => setHeard(txt)
    });
    if (flow !== S.flow) return;
    micState('idle');
    await handleHeard(r, purpose);
  }

  async function handleHeard(r, purpose) {
    if (r.aborted) return;
    if (r.error === 'unsupported') return showTyping(t('noVoiceSupport'));
    if (r.error === 'mic-blocked') return showTyping(t('micBlocked'));
    if (r.error === 'server-stt-failed') return fail('unclear', purpose);
    const text = (r.transcript || '').trim();
    if (!text || r.error === 'no-speech') return fail('noSpeech', purpose);
    // Very low recognizer confidence on a very short phrase = probably noise. Ask again instead of guessing.
    if (typeof r.confidence === 'number' && r.confidence < 0.35 && text.split(/\s+/).length < 3) return fail('unclear', purpose);
    // "Change the language to English" by voice: switch the whole screen and the voice at once.
    const want = I18N.languageCommand(text);
    if (want) {
      setLang(want);
      S.stage = purpose === 'location' ? 'location' : 'idle';
      micState('idle'); setHeard('');
      await say(I18N.LANG_CHANGED[want]);
      if (purpose === 'location') { await say(t('askLocation')); return listenFor('location'); }
      setStatus(t('tapToSpeak'));
      return;
    }
    // If they spoke in a different language than selected, quietly switch to it.
    const detected = I18N.detectLang(text);
    if (detected && detected !== 'en' && detected !== S.lang) setLang(detected);
    await processText(text, purpose, r.confidence);
  }

  async function processText(text, purpose, confidence) {
    const flow = ++S.flow;
    setHeard(text);
    S.stage = 'thinking';
    micState('thinking');
    setStatus(t('thinking'));
    let a;
    try {
      a = await api('/api/analyze', {
        text, lang: S.lang, city: S.city,
        previous: purpose === 'complaint' ? null : S.text
      });
    } catch (err) {
      micState('idle');
      return fail('unclear', purpose);
    }
    if (flow !== S.flow) return;
    micState('idle');
    S.text = a.fullText || text;

    if (a.noSpeech) return fail('noSpeech', purpose);
    if (a.notUnderstood) return fail('notComplaint', purpose);
    if (a.needsLocation) {
      S.stage = 'location';
      await say(t('askLocation'));
      if (flow !== S.flow) return;
      return listenFor('location');
    }

    S.analysis = Object.assign(a, { confidence: confidence != null && confidence < 0.6 ? 'low' : a.confidence });
    if (a.city && a.city !== S.city && S.config.cities[a.city] && S.config.cities[a.city].live) { S.city = a.city; $('city').value = a.city; }
    showReadback(a);
    S.stage = 'confirm';
    // Confirmation is done on screen (simpler and more reliable than voice yes/no).
    // In "read the screen aloud" mode, the details are also read out for people who can't see well.
    await say(A.readaloud ? spokenReadback(a) + ' ' + t('confirmPrompt') : t('confirmPrompt'));
    if (flow !== S.flow || S.stage !== 'confirm') return;
    setStatus(t('confirmPrompt'));
  }

  // ---------- Structured read-back: City / Area / Ward / Issue / Photo ----------
  const URGENT = { en: 'Urgent', hi: 'अर्जेंट', ta: 'அவசரம்', bn: 'জরুরি' };
  function localCity(key) {
    const c = S.config.cities[key];
    return c ? ((c.local && c.local[S.lang]) || c.name) : key;
  }
  function localArea(cityKey, areaName) {
    const c = S.config.cities[cityKey];
    const a = c && c.areas.find(x => x.name === areaName);
    return a ? ((a.local && a.local[S.lang]) || a.name) : areaName;
  }
  function fieldsFor(i) {
    const city = S.analysis && S.analysis.city ? S.analysis.city : S.city;
    return [
      ['fCity', localCity(city)],
      ['fArea', localArea(city, i.area)],
      ['fWard', i.ward ? String(i.ward) : '—'],
      ['fIssue', I18N.cat(i.category, S.lang) + (i.urgency === 'high' ? ' · ' + URGENT[S.lang] : '')],
      ['fPhoto', S.photo ? t('photoYes') : t('photoNo')]
    ];
  }
  function spokenReadback(a) {
    const parts = [];
    if (a.issues.length > 1) parts.push(t('twoIssues', { n: a.issues.length }));
    a.issues.forEach(i => {
      const f = fieldsFor(i).filter(([k, v]) => k !== 'fPhoto' && v !== '—');
      parts.push(f.map(([k, v]) => t(k) + ' ' + v.replace(' · ', ', ')).join(', ') + '.');
    });
    parts.push(t('isCorrect'));
    return parts.join(' ');
  }
  function showReadback(a) {
    const box = $('issues');
    box.innerHTML = '';
    a.issues.forEach(i => {
      const card = document.createElement('div');
      card.className = 'fields urgency-' + i.urgency;
      card.innerHTML = '<dl></dl>';
      const dl = card.querySelector('dl');
      fieldsFor(i).forEach(([k, v]) => {
        const dt = document.createElement('dt'); dt.textContent = t(k);
        const dd = document.createElement('dd'); dd.textContent = v;
        if (k === 'fPhoto') dd.className = S.photo ? 'ok' : 'no';
        if (k === 'fIssue' && i.urgency === 'high') dd.className = 'urgent';
        dl.append(dt, dd);
      });
      box.appendChild(card);
    });
    $('question').textContent = t('isCorrect');
    $('yesNoHint').textContent = '';
    show('readback', true);
    show('done', false);
  }

  // ---------- Photo (optional) ----------
  // Shrink big phone photos before upload so it stays fast on slow networks.
  function shrinkImage(file, max = 1280) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Not an image')); };
      img.src = url;
    });
  }
  function setPhoto(dataUrl) {
    S.photo = dataUrl;
    $('photoThumb').src = dataUrl || '';
    show('photoAdded', Boolean(dataUrl));
    show('photoBtn', !dataUrl);
    if (S.analysis && S.analysis.issues && !$('readback').classList.contains('hidden')) showReadback(S.analysis);
  }
  async function pickPhoto(file) {
    if (!file) return;
    try {
      setPhoto(await shrinkImage(file));
      Voice.speak(t('photoAdded'), S.lang);
    } catch (_) { /* ignore non-images */ }
  }
  async function addPhotoLater(id) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      if (!input.files[0]) return;
      try {
        const photo = await shrinkImage(input.files[0]);
        await api('/api/complaints/photo', { id, phone: phone(), photo });
        Voice.speak(t('photoAdded'), S.lang);
        renderMine();
      } catch (_) {}
    };
    input.click();
  }

  const YES = ['yes', 'yeah', 'yep', 'yup', 'correct', 'right', 'ok', 'okay', 'haan', 'han', 'ha', 'sahi', 'ji', 'theek', 'aama', 'aamaa', 'amam', 'sari', 'seri',
    'हाँ', 'हां', 'हा', 'जी', 'सही', 'ठीक', 'ஆமா', 'ஆமாம்', 'ஆம்', 'சரி', 'ஓகே', 'হ্যাঁ', 'হ্যা', 'হাঁ', 'ঠিক', 'হুম'];
  const NO = ['no', 'nope', 'wrong', 'nahi', 'nahin', 'nai', 'galat', 'illa', 'illai', 'thappu',
    'नहीं', 'नही', 'ना', 'गलत', 'ग़लत', 'இல்லை', 'இல்ல', 'தப்பு', 'வேண்டாம்', 'না', 'ভুল', 'নাহ'];

  function classifyYesNo(text) {
    const tokens = (text || '').toLowerCase().replace(/[.,!?।]/g, ' ').split(/\s+/).filter(Boolean);
    if (tokens.some(w => NO.includes(w))) return 'no';
    if (tokens.some(w => YES.includes(w))) return 'yes';
    return null;
  }

  async function listenYesNo() {
    if (!Voice.canListen()) return;
    const flow = S.flow;
    micState('listening');
    const r = await Voice.listen(S.lang, { short: true, maxMs: 7000, noSpeechMs: 6000, city: S.city });
    if (flow !== S.flow || S.stage !== 'confirm') return;
    micState('idle');
    const ans = classifyYesNo(r.transcript);
    if (ans === 'yes') return confirm();
    if (ans === 'no') return askChange();
    setStatus(t('sayYesNo')); // buttons stay on screen
  }

  async function confirm() {
    if (!S.analysis) return;
    const flow = ++S.flow;
    Voice.abort();
    S.stage = 'thinking';
    micState('thinking');
    try {
      const res = await api('/api/complaints', {
        phone: phone(), lang: S.lang, city: S.city, transcript: S.text,
        issues: S.analysis.issues, confidence: S.analysis.confidence, engine: S.analysis.engine,
        photo: S.photo || undefined, fileMs: S.flowStart ? Date.now() - S.flowStart : undefined
      });
      if (flow !== S.flow) return;
      micState('idle');
      S.stage = 'done';
      S.fails = 0;
      show('readback', false);
      // Clean summary: title, then the complaint number(s) and department(s) as tidy rows.
      $('doneMsg').innerHTML = '';
      const title = document.createElement('h2'); title.className = 'done-title'; title.textContent = t('filedTitle');
      $('doneMsg').appendChild(title);
      if (res.created.some(c => c.duplicateOf)) {
        const d = document.createElement('p'); d.className = 'done-note'; d.textContent = t('duplicate');
        $('doneMsg').appendChild(d);
      }
      $('doneIds').innerHTML = res.created.map(c => `
        <dl class="done-rows">
          <dt>${t('numLabel')}</dt><dd class="idchip">${c.id}</dd>
          <dt>${t('deptLabel')}</dt><dd>${c.department}</dd>
        </dl>`).join('');
      // Pilot question (one tap, optional): is this their first civic complaint ever?
      const ft = document.createElement('div');
      ft.className = 'firsttime';
      ft.innerHTML = `<p></p><div class="yesno"><button class="btn small" data-ft="0"></button><button class="btn small" data-ft="1"></button></div>`;
      ft.querySelector('p').textContent = t('firstTimeQ');
      ft.querySelector('[data-ft="1"]').textContent = t('yes');
      ft.querySelector('[data-ft="0"]').textContent = t('no');
      ft.querySelectorAll('[data-ft]').forEach(b => {
        b.onclick = () => {
          api('/api/complaints/firsttime', { ids: res.created.map(c => c.id), phone: phone(), firstTime: b.dataset.ft === '1' }).catch(() => {});
          ft.innerHTML = `<p class="muted">${t('thanksShort')}</p>`;
        };
      });
      $('doneIds').appendChild(ft);
      show('done', true);
      renderMine();
      Voice.buzz([80, 60, 80]);
      await speakEl($('doneMsg'), res.message);
      setStatus(t('tapToSpeak'));
    } catch (err) {
      micState('idle');
      fail('unclear', 'complaint');
    }
  }

  async function askChange() {
    const flow = ++S.flow;
    Voice.abort();
    show('readback', false);
    S.stage = 'change';
    await say(t('askChange'));
    if (flow !== S.flow) return;
    listenFor('change');
  }

  // Something went wrong: say why, and after two failures offer a human callback.
  async function fail(kind, purpose) {
    const flow = ++S.flow;
    S.fails++;
    micState('idle');
    S.stage = purpose === 'location' ? 'location' : purpose === 'change' ? 'change' : 'idle';
    if (S.fails >= 2) {
      await say(t(kind));
      if (flow !== S.flow) return;
      $('callbackQ').textContent = t('callbackOffer');
      show('callback', true);
      await Voice.speak(t('callbackOffer'), S.lang);
      return;
    }
    await say(t(kind));
  }

  async function requestCallback() {
    const res = await api('/api/callback', { phone: phone(), lang: S.lang, city: S.city, transcript: S.text });
    show('callback', false);
    S.fails = 0;
    await say(res.message);
  }

  function showTyping(msg) {
    setStatus(msg);
    Voice.speak(msg, S.lang);
    $('typebox').open = true;
    $('typed').focus();
  }

  // ---------- My complaints ----------
  // ---------- Profile side pane ----------
  function initials(name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  }
  function fillAvatar(el, user) {
    el.innerHTML = '';
    if (user && user.photo) { const img = document.createElement('img'); img.src = user.photo; img.alt = ''; el.appendChild(img); }
    else el.textContent = initials(user && user.name);
  }
  function isVerified(user) { return Boolean(user && (user.phone || user.via)); }
  function renderProfile(complaints) {
    const u = S.user;
    show('profileBtn', Boolean(u));
    if (!u) return;
    fillAvatar($('profileBtnAvatar'), u);
    fillAvatar($('pAvatar'), u);
    $('pName').textContent = u.name || '';
    const ok = isVerified(u);
    show('pTick', ok);
    show('pVerify', !ok);
    $('pVia').textContent = ok ? t('verifiedVia') + (u.via ? ' · ' + u.via.replace(/\s*\(demo\)/i, '') : '') : t('notVerified');
    if (complaints) {
      const n = st => complaints.filter(c => st.includes(c.status)).length;
      $('pActive').textContent = n(['received']);
      $('pProgress').textContent = n(['in_progress', 'awaiting_citizen']);
      $('pResolved').textContent = n(['resolved']);
    }
  }
  function initProfile() {
    const setOpen = open => {
      show('profilePane', open);
      show('profileScrim', open);
      document.body.classList.toggle('sheet-open', open);
      $('profileBtn').setAttribute('aria-expanded', String(open));
      if (open) renderMine();
    };
    S.closeProfile = () => setOpen(false);
    $('profileBtn').onclick = () => setOpen(true);
    $('profileClose').onclick = () => setOpen(false);
    $('profileScrim').onclick = () => setOpen(false);
    $('pVerify').onclick = () => { setOpen(false); $('signOut').onclick(); };
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
  }

  async function renderMine() {
    const p = S.user && S.user.id;
    const box = $('mine');
    if (!p) { box.innerHTML = `<p class="muted">${t('noComplaints')}</p>`; renderProfile([]); return; }
    let data;
    try { data = await api('/api/complaints?phone=' + encodeURIComponent(p)); } catch (_) { return; }
    renderProfile(data.complaints);
    if (!data.complaints.length) { box.innerHTML = `<p class="muted">${t('noComplaints')}</p>`; return; }
    box.innerHTML = '';
    data.complaints.forEach(c => {
      const last = c.updates[c.updates.length - 1];
      const el = document.createElement('div');
      el.className = 'mine-item';
      el.innerHTML = `<span class="icon">${I18N.CATEGORY_ICONS[c.category] || '📢'}</span>
        <div class="mine-body"><strong></strong><small></small><p class="upd"></p>
          ${c.photo ? '' : `<button class="btn small addphoto">📷 ${t('addPhotoLater')}</button>`}</div>
        ${c.photo ? `<img class="thumb small" src="${c.photo}" alt="">` : ''}
        <button class="play" title="${t('listen')}">▶</button>`;
      el.querySelector('strong').textContent = c.summary;
      el.querySelector('small').innerHTML = `${c.id} · <span class="badge s-${c.status}">${I18N.status(c.status, S.lang)}</span>`;
      el.querySelector('.upd').textContent = last ? last.message : '';
      el.querySelector('.play').onclick = () => Voice.speak(last ? last.message : c.summary, c.lang);
      const ap = el.querySelector('.addphoto');
      if (ap) ap.onclick = () => addPhotoLater(c.id);
      if (c.status === 'awaiting_citizen') {
        // "Is it really fixed?" The complaint closes only when the citizen says yes.
        const q = document.createElement('div');
        q.className = 'fixq';
        q.innerHTML = `<p></p><div class="yesno"><button class="btn no small"></button><button class="btn yes small"></button></div>`;
        q.querySelector('p').textContent = t('fixQuestion');
        q.querySelector('.yes').textContent = t('fixYes');
        q.querySelector('.no').textContent = t('fixNo');
        const send = async fixed => {
          q.querySelectorAll('button').forEach(b => { b.disabled = true; });
          try {
            const r = await api('/api/complaints/answer', { id: c.id, phone: phone(), fixed });
            toast(r.message);
            Voice.speak(r.message, S.lang);
          } catch (_) {}
          renderMine();
        };
        q.querySelector('.yes').onclick = () => send(true);
        q.querySelector('.no').onclick = () => send(false);
        el.appendChild(q); // full width under the complaint
      }
      box.appendChild(el);
    });
  }

  // ---------- Easy mode (accessibility) ----------
  const A11Y_KEYS = ['large', 'contrast', 'slow', 'tapany', 'readaloud'];
  const A = {};
  function applyA11y() {
    const root = document.documentElement;
    root.classList.toggle('a11y-large', !!A.large);
    root.classList.toggle('a11y-contrast', !!A.contrast);
    root.classList.toggle('a11y-tapany', !!A.tapany);
    Voice.setRate(A.slow ? 0.75 : 1);
    document.querySelectorAll('[data-a11y]').forEach(cb => { cb.checked = !!A[cb.dataset.a11y]; });
  }
  function initA11y() {
    A11Y_KEYS.forEach(k => { A[k] = store.get('raise.a11y.' + k) === '1'; });
    applyA11y();
    const setOpen = open => {
      show('a11yPanel', open);
      show('a11yScrim', open);
      document.body.classList.toggle('sheet-open', open);
      $('a11yBtn').setAttribute('aria-expanded', String(open));
    };
    $('a11yBtn').onclick = () => setOpen($('a11yPanel').classList.contains('hidden'));
    $('a11yDone').onclick = () => setOpen(false);
    $('a11yScrim').onclick = () => setOpen(false);
    document.querySelectorAll('[data-a11y]').forEach(cb => {
      cb.onchange = () => {
        A[cb.dataset.a11y] = cb.checked;
        store.set('raise.a11y.' + cb.dataset.a11y, cb.checked ? '1' : '0');
        applyA11y();
        if (cb.checked) Voice.speak(cb.closest('label').innerText.replace(/[^\p{L}\p{M}\s]/gu, '').trim(), S.lang);
      };
    });
    // Space bar = talk (for keyboard and screen-reader users)
    document.addEventListener('keydown', e => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
      if (e.code === 'Space' && !typing) { e.preventDefault(); onMic(); }
    });
    document.addEventListener('click', e => {
      const interactive = e.target.closest('button, input, select, textarea, a, summary, label, details, .a11y-panel, .scrim');
      // Tap anywhere: the whole screen becomes the talk button
      if (A.tapany && !interactive) { onMic(); return; }
      // Read aloud: tap any text to hear it
      if (A.readaloud && !interactive) {
        const el = e.target.closest('h1, h2, p, strong, small, .issue, .mine-item, .steps li, .promise span');
        if (el && el.innerText.trim()) Voice.speak(el.innerText.trim(), S.lang);
      }
    });
  }

  // ---------- Sign in (DigiLocker or Aadhaar + OTP; demo values: Aadhaar "test", OTP "60") ----------
  function toast(msg) {
    const el = $('topToast');
    el.textContent = '✓ ' + msg;
    el.classList.remove('hidden', 'pop'); void el.offsetWidth; el.classList.add('pop');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.add('hidden'), 1800);
  }
  function showView() {
    show('loginView', !S.user);
    show('appView', Boolean(S.user));
    renderProfile();
    if (S.user) { $('hello').textContent = t('hello', { name: S.user.name }); setStatus(t('tapToSpeak')); renderMine(); }
  }
  function signedIn(user) {
    clearTimeout(toast.t);
    $('topToast').classList.add('hidden');
    S.user = user;
    store.set('raise.user', JSON.stringify(user));
    Voice.buzz([60, 40, 60]);
    // Opened from the SMS / WhatsApp link: pre-fill the caller's number.
    const vt = new URLSearchParams(location.search).get('v');
    if (vt) fetch('/api/verify/token?t=' + encodeURIComponent(vt)).then(r => r.ok ? r.json() : null).then(j => { if (j && j.phone) $('mobileInput').value = j.phone; }).catch(() => {});
    showView();
  }
  function initLogin() {
    try { S.user = JSON.parse(store.get('raise.user') || 'null'); } catch (_) { S.user = null; }
    $('digiBtn').onclick = async () => {
      $('loginError').textContent = '';
      try { const r = await api('/api/login', { method: 'digilocker', mobile: $('mobileInput').value.trim() }); signedIn(r.user); if (r.upgraded) toast(t('verifiedToast')); }
      catch (err) { $('loginError').textContent = t('badLogin'); }
    };
    let otpSent = false;
    $('loginForm').onsubmit = async e => {
      e.preventDefault();
      $('loginError').textContent = '';
      try {
        if (!otpSent) {
          await api('/api/login/otp', { aadhaar: $('aadhaarInput').value.trim() });
          otpSent = true;
          show('otpField', true);
          $('otpInput').value = '000000';
          $('loginBtn').textContent = t('cont');
          $('loginBtn').dataset.t = 'cont';
          toast(t('otpToast'));
        } else {
          const r = await api('/api/login', { method: 'aadhaar', aadhaar: $('aadhaarInput').value.trim(), otp: $('otpInput').value.trim(), mobile: $('mobileInput').value.trim() });
          signedIn(r.user);
          if (r.upgraded) toast(t('verifiedToast'));
        }
      } catch (err) { $('loginError').textContent = t('badLogin'); }
    };
    // Official login: a 5-second "redirecting" card (with ✕ to cancel), then the Command Centre sign-in page.
    let redirTimer = null;
    const closeRedir = () => { clearInterval(redirTimer); redirTimer = null; show('redirCard', false); show('redirScrim', false); };
    $('offLoginBtn').onclick = () => {
      let n = 5;
      const ring = $('redirRing');
      const paint = () => { $('redirNum').textContent = n; $('redirSec').textContent = n; ring.style.strokeDashoffset = String(176 * (1 - n / 5)); };
      paint();
      show('redirCard', true); show('redirScrim', true);
      clearInterval(redirTimer);
      redirTimer = setInterval(() => {
        n--;
        if (n <= 0) { clearInterval(redirTimer); location.href = '/official'; return; }
        paint();
      }, 1000);
    };
    $('redirClose').onclick = closeRedir;
    $('redirScrim').onclick = closeRedir;
    $('signOut').onclick = () => {
      if (S.closeProfile) S.closeProfile();
      store.set('raise.user', '');
      S.user = null;
      otpSent = false;
      show('otpField', false);
      $('aadhaarInput').value = 'test'; $('otpInput').value = '';
      $('loginBtn').textContent = t('getOtp'); $('loginBtn').dataset.t = 'getOtp';
      resetFlow();
      showView();
    };
    showView();
  }

  // ---------- Wire up ----------
  async function init() {
    S.config = await api('/api/config');
    Voice.init(S.config);
    initExtraLang();
    renderCities();
    setLang(S.lang);
    console.info('Raise voice:', S.config.stt, '| understanding:', S.config.llm || 'rule engine');
    if (!Voice.canListen()) setStatus(t('noVoiceSupport'));

    initA11y();
    initProfile();
    initLogin();
    $('mic').onclick = e => { e.stopPropagation(); onMic(); };
    $('stopBtn').onclick = e => { e.stopPropagation(); stopAll(); };
    Voice.onSpeaking(on => { speaking = on; updateStop(); });
    $('photoBtn').onclick = () => { Voice.abort(); $('photoInput').click(); };
    $('photoInput').onchange = () => { pickPhoto($('photoInput').files[0]); $('photoInput').value = ''; };
    $('photoRemove').onclick = () => setPhoto(null);
    $('photoChange').onclick = () => $('photoInput').click();
    $('yesBtn').onclick = () => confirm();
    $('noBtn').onclick = () => askChange();
    $('again').onclick = () => { resetFlow(); };
    $('cbYes').onclick = () => requestCallback();
    $('cbNo').onclick = () => { show('callback', false); S.fails = 0; resetFlow(); };
    $('typeForm').onsubmit = e => {
      e.preventDefault();
      const txt = $('typed').value.trim();
      if (!txt) return;
      $('typed').value = '';
      const purpose = S.stage === 'location' ? 'location' : S.stage === 'change' ? 'change' : 'complaint';
      if (purpose === 'complaint') resetFlow();
      if (!S.flowStart) S.flowStart = Date.now();
      processText(txt, purpose, null);
    };
    setInterval(renderMine, 15000); // pick up status changes made by officials
  }

  init().catch(err => setStatus('Could not start: ' + err.message));
})();

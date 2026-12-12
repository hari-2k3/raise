// Official console: spoken daily brief, voice Q&A, clusters, ward map, status updates.
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} }
  };
  const S = { city: 'chennai', lang: store.get('raise.off.lang') || 'en', filter: 'open', data: null, config: null, seen: new Set(), firstLoad: true };

  async function api(path, body) {
    const r = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Request failed');
    return j;
  }

  const ago = iso => {
    const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min ago';
    const h = Math.round(m / 60);
    return h < 24 ? h + 'h ago' : Math.round(h / 24) + 'd ago';
  };

  const show = (id, on) => $(id).classList.toggle('hidden', !on);
  // Size a <select> to its chosen option (browsers size it to the longest option, leaving a gap).
  function fitSelect(sel) {
    const o = sel.options[sel.selectedIndex]; if (!o) return;
    const cs = getComputedStyle(sel), cv = fitSelect.c || (fitSelect.c = document.createElement('canvas').getContext('2d'));
    cv.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    sel.style.width = Math.ceil(cv.measureText(o.text).width + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 4) + 'px';
  }

  // ---------- Brief + questions ----------
  function renderBrief(b) {
    const el = $('briefText');
    const p = b.points;
    if (!p) { el.textContent = b.text; return; }
    const items = (p.items || []).map(it => {
      const up = typeof it.trend === 'number' && it.trend > 0;
      return `<li${up ? ' class="up"' : ''}><b>${esc(it.title)}</b>${it.meta ? ` <span>— ${esc(it.meta)}</span>` : ''}</li>`;
    }).join('');
    const notes = (p.notes || []).map(n => `<li class="bp-${esc(n.kind)}">${n.kind === 'ai' ? '<b class="bp-ai">AI suggests</b> ' : ''}${esc(n.text)}</li>`).join('');
    el.innerHTML = `<p class="bp-lead">${esc(p.lead)}</p>${items || notes ? `<ul class="bp-list">${items}${notes}</ul>` : ''}`;
  }

  async function playBrief() {
    const btn = $('playBrief');
    if (btn.dataset.playing === '1') { Voice.hush(); btn.dataset.playing = ''; btn.textContent = '▶ Play brief'; return; }
    btn.disabled = true;
    const loader = AILoader.mount($('briefText'), {
      title: 'Preparing your brief',
      steps: ["Reading today's complaints…", 'Grouping them by area…', 'Checking urgency and callbacks…', 'Comparing with yesterday…', 'Writing your brief…']
    });
    try {
      const b = await api(`/api/official/brief?city=${S.city}&lang=${S.lang}`);
      await loader.done();
      renderBrief(b);
      btn.disabled = false;
      btn.dataset.playing = '1';
      btn.textContent = '■ Stop';
      await Voice.speak(b.text, S.lang);
    } catch (err) {
      loader.stop();
      $('briefText').textContent = 'Could not load the brief: ' + err.message;
    }
    btn.disabled = false;
    btn.dataset.playing = '';
    btn.textContent = '▶ Play brief';
  }

  async function ask(question, byVoice) {
    if (!question) return;
    $('askInput').value = question;
    const loader = AILoader.mount($('answer'), {
      title: 'Finding the answer',
      steps: ['Understanding your question…', 'Searching complaints…', 'Writing the answer…'],
      min: 1000
    });
    try {
      const a = await api('/api/official/ask', { question, city: S.city, lang: S.lang });
      await loader.done();
      $('answer').textContent = a.text;
      if (byVoice) await Voice.speak(a.text, a.engine === 'llm' ? S.lang : 'en'); // typed question: answer on screen only
    } catch (err) {
      loader.stop();
      $('answer').textContent = 'Could not answer: ' + err.message;
    }
  }

  async function askByVoice() {
    const mic = $('askMic');
    if (Voice.isListening()) { Voice.stop(); return; }
    if (!Voice.canListen()) { $('answer').textContent = 'Voice input needs Chrome (or a Sarvam key). You can type the question instead.'; return; }
    mic.dataset.state = 'listening';
    $('answer').textContent = 'Listening…';
    const r = await Voice.listen(S.lang, { maxMs: 20000, city: S.city, onPartial: txt => { $('askInput').value = txt; } });
    mic.dataset.state = 'idle';
    if (r.error === 'mic-blocked') { $('answer').textContent = 'Microphone is blocked. Allow it, or type the question.'; return; }
    if (!r.transcript) { $('answer').textContent = "I didn't hear a question. Tap the mic and ask again."; return; }
    ask(r.transcript, true);
  }

  // ---------- Rendering ----------
  function renderStats(s) {
    const items = [
      ['Open complaints', s.open, '', 'open'],
      ['High urgency', s.high, 'hot', 'high'],
      ['Past time limit', s.overdue, s.overdue ? 'hot' : '', 'overdue'],
      ['Asked citizen: fixed?', s.awaiting, '', 'awaiting'],
      ['Reopened by citizen', s.reopened, s.reopened ? 'warn' : '', 'reopened'],
      ['Waiting for callback', s.callbacks, s.callbacks ? 'warn' : '', 'callbacks']
    ];
    $('stats').innerHTML = items.map(([label, n, cls, go]) => `<button type="button" class="stat ${cls}" data-go="${go}" aria-label="${label}: ${n}. Show them"><b>${n}</b><span>${label}</span></button>`).join('');
    $('stats').querySelectorAll('[data-go]').forEach(b => { b.onclick = () => goStat(b.dataset.go); });
  }

  // Tapping a number card jumps to the matching list.
  function goStat(go) {
    if (go === 'callbacks') { $('callbacks').previousElementSibling.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    S.filter = go;
    $('filters').querySelectorAll('button').forEach(x => x.classList.toggle('active', x.dataset.f === go));
    if (S.data) renderComplaints(S.data.complaints);
    $('filters').closest('.list-head').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function trendLabel(g) {
    if (g.trend === 'new') return '<span class="trend up">new today</span>';
    if (g.trend === 'flat') return '<span class="trend">no new</span>';
    if (g.trend > 0) return `<span class="trend up">▲ ${g.trend}%</span>`;
    if (g.trend < 0) return `<span class="trend down">▼ ${Math.abs(g.trend)}%</span>`;
    return '<span class="trend">= same</span>';
  }

  function renderClusters(list) {
    const rows = list.filter(g => g.open > 0).slice(0, 8);
    if (!rows.length) { $('clusters').innerHTML = '<p class="muted">No open issues. 🎉</p>'; return; }
    const max = Math.max(...rows.map(g => g.open));
    $('clusters').innerHTML = rows.map(g => `
      <div class="cluster">
        <span class="icon">${I18N.CATEGORY_ICONS[g.category] || '📢'}</span>
        <div class="cl-body">
          <div class="cl-title"><b>${esc(I18N.cat(g.category, 'en'))}</b> · ${esc(g.area)}${g.ward ? ' (Ward ' + g.ward + ')' : ''}</div>
          <div class="bar"><i style="width:${Math.round((g.open / max) * 100)}%"></i></div>
          <small>${g.open} open · ${g.last24} in last 24h ${g.high ? '· <span class="hot">' + g.high + ' urgent</span>' : ''}</small>
        </div>
        ${trendLabel(g)}
      </div>`).join('');
  }

  function renderWardMap(data) {
    const counts = {};
    data.complaints.filter(c => c.status !== 'resolved').forEach(c => { counts[c.area] = (counts[c.area] || 0) + 1; });
    const max = Math.max(1, ...Object.values(counts));
    $('wardmap').innerHTML = data.areas.map(a => {
      const n = counts[a.name] || 0;
      const heat = n / max;
      return `<button type="button" class="ward${n ? '' : ' zero'}${S.area === a.name ? ' active' : ''}" data-area="${esc(a.name)}" style="--heat:${heat.toFixed(2)}" ${n ? `title="Show ${n} open complaint${n === 1 ? '' : 's'} in ${esc(a.name)}"` : 'disabled'}><b>${n}</b><span>${esc(a.name)}</span><small>${a.ward ? 'Ward ' + a.ward : '&nbsp;'}</small></button>`;
    }).join('');
    $('wardmap').querySelectorAll('[data-area]').forEach(b => { b.onclick = () => setArea(S.area === b.dataset.area ? null : b.dataset.area, true); });
  }

  function renderCallbacks(list) {
    if (!list.length) { $('callbacks').innerHTML = '<p class="muted">No pending callbacks.</p>'; return; }
    $('callbacks').innerHTML = list.map(cb => `
      <div class="cb">
        <div><b>📞 ${esc(cb.phone)}</b> <small>${esc(I18N.LANGS[cb.lang] ? I18N.LANGS[cb.lang].label : cb.lang)} · ${ago(cb.createdAt)}</small>
        <p class="muted">${esc(cb.transcript || 'Could not be understood by voice')}</p></div>
        <button class="btn small" data-cb="${esc(cb.id)}">Mark called</button>
      </div>`).join('');
    $('callbacks').querySelectorAll('[data-cb]').forEach(b => { b.onclick = async () => { await api('/api/official/callback-done', { id: b.dataset.cb }); load(); }; });
  }

  function filtered(list) {
    if (S.filter === 'open') return list.filter(c => c.status !== 'resolved');
    if (S.filter === 'high') return list.filter(c => c.urgency === 'high' && c.status !== 'resolved');
    if (S.filter === 'unverified') return list.filter(c => c.verifyState && c.verifyState !== 'verified' && c.status !== 'resolved');
    if (S.filter === 'resolved') return list.filter(c => c.status === 'resolved');
    if (S.filter === 'overdue') return list.filter(c => c.overdue);
    if (S.filter === 'reopened') return list.filter(c => c.reopens > 0 && c.status !== 'resolved');
    if (S.filter === 'escalated') return list.filter(c => (c.level || 0) > 0 && !c.duplicateOf && c.status !== 'resolved'); // what the zonal officer / head of department sees
    if (S.filter === 'awaiting') return list.filter(c => c.status === 'awaiting_citizen' && !c.duplicateOf);
    return list;
  }

  // Date filter: Today / last 7 / last 30 / all time / custom from–to (local dates).
  function inDate(c) {
    const d = S.date || { mode: 'all' };
    if (d.mode === 'all') return true;
    const t = new Date(c.createdAt).getTime();
    const startOfDay = x => { const z = new Date(x); z.setHours(0, 0, 0, 0); return z.getTime(); };
    if (d.mode === 'today') return t >= startOfDay(Date.now());
    if (d.mode === '7' || d.mode === '30') return t >= startOfDay(Date.now() - (Number(d.mode) - 1) * 864e5);
    if (d.mode === 'custom') {
      const from = d.from ? new Date(d.from + 'T00:00:00').getTime() : -Infinity;
      const to = d.to ? new Date(d.to + 'T23:59:59.999').getTime() : Infinity;
      return t >= from && t <= to;
    }
    return true;
  }

  // Ward map click: show only that area's complaints (tap again or × to clear).
  function setArea(name, scroll) {
    S.area = name || null;
    $('areaChip').classList.toggle('hidden', !S.area);
    $('areaChipName').textContent = S.area || '';
    if (S.area && S.filter !== 'open' && S.filter !== 'all') {
      S.filter = 'open';
      $('filters').querySelectorAll('button').forEach(x => x.classList.toggle('active', x.dataset.f === 'open'));
    }
    if (S.data) { renderComplaints(S.data.complaints); renderWardMap(S.data); }
    if (S.area && scroll) $('complaints').closest('.card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderComplaints(list) {
    const rows = filtered(list).filter(inDate).filter(c => !S.area || c.area === S.area);
    $('dateCount').textContent = rows.length + (rows.length === 1 ? ' complaint' : ' complaints');
    if (!rows.length) { $('complaints').innerHTML = '<p class="muted">Nothing here for these dates.</p>'; return; }
    $('complaints').innerHTML = rows.map(c => {
      const isNew = !S.firstLoad && !S.seen.has(c.id);
      return `
      <div class="row ${isNew ? 'flash' : ''} urgency-${c.urgency}">
        <span class="icon">${I18N.CATEGORY_ICONS[c.category] || '📢'}</span>
        <div class="row-body">
          <div class="row-top"><b class="mono">${esc(c.id)}</b> · ${esc(I18N.cat(c.category, 'en'))} · ${esc(c.area)}${c.ward ? ' (Ward ' + c.ward + ')' : ''}
            ${c.urgency === 'high' ? '<span class="pill hot">urgent</span>' : ''}
            ${c.duplicateOf ? `<span class="pill">same as ${esc(c.duplicateOf)}</span>` : ''}
            ${c.supporters ? `<span class="pill">+${c.supporters} more citizens</span>` : ''}
            ${c.unverifiedSupporters ? `<span class="pill warn">+${c.unverifiedSupporters} unverified</span>` : ''}
            ${c.verifyState === 'pending' ? `<span class="pill warn">⏳ unverified · KYC due ${esc(new Date(c.verifyBy).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</span>` : ''}
            ${c.verifyState === 'expired' ? '<span class="pill warn">unverified · KYC window ended</span>' : ''}
            ${c.source === 'call' ? '<span class="pill">📞 call</span>' : ''}
            ${c.confidence === 'low' ? '<span class="pill warn">check transcript</span>' : ''}
            ${c.photo ? '<span class="pill">📷 photo</span>' : ''}
            ${c.appealPhoto ? '<span class="pill red">📷 appeal photo</span>' : ''}
            ${c.location ? `<a class="pill" href="https://www.google.com/maps?q=${encodeURIComponent(c.location.lat + ',' + c.location.lng)}" target="_blank" rel="noopener" title="Approximate location shared by the citizen">📍 within ~${esc(c.location.accuracy || 110)} m${c.location.road ? ' · ' + esc(c.location.road) : ''}</a>` : ''}
            ${c.landmark ? `<span class="pill">🏁 near ${esc(c.landmark)}</span>` : ''}
            ${c.roadOwner && c.roadOwner.matched ? `<span class="pill" title="Raise picked the department from the road name. Forward if this is wrong.">🛣 ${esc(c.roadOwner.road)} → ${esc(I18N.dept(c.roadOwner.dept, 'en'))}</span>` : ''}
            ${!c.duplicateOf && c.level ? `<span class="pill warn">⬆ ${esc(I18N.level(c.level, 'en'))}</span>` : ''}
            ${!c.duplicateOf && c.status !== 'resolved' && c.status !== 'awaiting_citizen' && c.dueAt ? dueLabel(c) : ''}
            ${c.forwards ? `<span class="pill">↪ forwarded from ${esc(I18N.dept(c.forwardHistory[0].from, 'en'))}</span>` : ''}
            ${c.reopens ? `<span class="pill hot">↩ citizen said not fixed${c.reopens > 1 ? ' ×' + c.reopens : ''}</span>` : ''}
            ${c.closedBy === 'citizen' ? '<span class="pill ok">✔ citizen confirmed fix</span>' : ''}
            ${c.closedBy === 'no_reply' ? '<span class="pill">closed · no reply in 3 days</span>' : ''}
          </div>
          <p class="quote">“${esc(c.transcript)}”</p>
          ${c.photo ? `<a href="${esc(c.photo)}" target="_blank" rel="noopener"><img class="thumb" src="${esc(c.photo)}" alt="Photo from citizen"></a>` : ''}
          ${c.appealPhoto ? `<a href="${esc(c.appealPhoto)}" target="_blank" rel="noopener" title="Appeal photo: citizen says it is not fixed"><img class="thumb appeal" src="${esc(c.appealPhoto)}" alt="Appeal photo from citizen"></a>` : ''}
          <small class="muted">${esc(I18N.LANGS[c.lang] ? I18N.LANGS[c.lang].label : c.lang)} · ${ago(c.createdAt)} · ${esc(I18N.dept(c.department || c.category, 'en'))}${c.status === 'awaiting_citizen' && c.fixAskedAt ? ' · asked citizen ' + ago(c.fixAskedAt) : ''}</small>
        </div>
        <div class="row-actions">
          <button class="btn small hear" data-hear="${esc(c.id)}">🔊 Hear citizen</button>
          <span class="badge s-${c.status}">${c.status === 'awaiting_citizen' ? 'Asked citizen: fixed?' : esc(I18N.status(c.status, 'en'))}</span>
          ${c.status !== 'resolved' && c.status !== 'awaiting_citizen' && !c.duplicateOf ? `
            <input class="note" data-note="${esc(c.id)}" placeholder="Note for citizen (optional)">
            ${c.status === 'received' ? `<button class="btn small" data-id="${esc(c.id)}" data-s="in_progress">Start work</button>` : ''}
            <button class="btn small primary" data-id="${esc(c.id)}" data-s="resolved" title="The citizen is asked to confirm before it closes">Mark fixed · ask citizen</button>
            <div class="fwd">
              <select data-fwd-to="${esc(c.id)}" aria-label="Forward to department">${deptOptions(c)}</select>
              <button class="btn small" data-fwd="${esc(c.id)}">↪ Forward</button>
            </div>` : ''}
        </div>
      </div>`;
    }).join('');
    $('complaints').querySelectorAll('[data-hear]').forEach(b => {
      b.onclick = () => {
        const c = list.find(x => x.id === b.dataset.hear);
        if (c) Voice.speak(c.transcript, c.lang);
      };
    });
    $('complaints').querySelectorAll('[data-fwd]').forEach(b => {
      b.onclick = async () => {
        const to = $('complaints').querySelector(`[data-fwd-to="${b.dataset.fwd}"]`).value;
        if (!to) return;
        const noteEl = $('complaints').querySelector(`[data-note="${b.dataset.fwd}"]`);
        b.disabled = true;
        try { await api('/api/official/forward', { id: b.dataset.fwd, to, note: noteEl ? noteEl.value.trim() : '' }); } catch (_) {}
        load();
      };
    });
    $('complaints').querySelectorAll('[data-s]').forEach(b => {
      b.onclick = async () => {
        const noteEl = $('complaints').querySelector(`[data-note="${b.dataset.id}"]`);
        b.disabled = true;
        await api('/api/official/status', { id: b.dataset.id, status: b.dataset.s, note: noteEl ? noteEl.value.trim() : '' });
        load();
      };
    });
  }

  function dueLabel(c) {
    const ms = Date.parse(c.dueAt) - Date.now();
    const h = Math.round(Math.abs(ms) / 3600000);
    const t = h < 1 ? (ms < 0 ? 'just now' : 'under 1h') : h < 48 ? h + 'h' : Math.round(h / 24) + 'd';
    return ms < 0 ? `<span class="pill hot">⏰ past time limit${h >= 1 ? ' by ' + t : ''}</span>` : `<span class="pill">⏱ due in ${t}</span>`;
  }

  function deptOptions(c) {
    const cur = c.department || c.category;
    return '<option value="">Send to…</option>' + (S.data ? S.data.departments : [])
      .filter(d => d.key !== cur).map(d => `<option value="${esc(d.key)}">${esc(d.name)}</option>`).join('');
  }

  function renderPilot(p) {
    if (!p) return;
    const langs = Object.entries(p.languages || {}).sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `${esc(I18N.LANGS[k] ? I18N.LANGS[k].label : k)} ${n}`).join(' · ') || '—';
    const answered = p.firstTime.yes + p.firstTime.no;
    const cells = [
      ['Complaints filed', p.filed],
      ['Median time to file', p.medianFileSec == null ? '—' : (p.medianFileSec < 90 ? p.medianFileSec + ' s' : Math.round(p.medianFileSec / 60) + ' min')],
      ['By phone call', p.filed ? Math.round(100 * p.byCall / p.filed) + '%' : '—'],
      ['First-ever complaint', answered ? Math.round(100 * p.firstTime.yes / answered) + '%' : '—'],
      ['Right department first time', p.sortedFirstTime == null ? '—' : p.sortedFirstTime + '%'],
      ['Fix confirmed / reopened', p.confirmedFixed + ' / ' + p.reopened]
    ];
    $('pilot').innerHTML = cells.map(([k, v]) => `<div class="pcell"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('') +
      `<p class="muted small">Languages: ${langs}</p>`;
  }

  function toast(c) {
    const el = $('toast');
    el.innerHTML = `<b>🔔 New voice complaint</b><span>${I18N.CATEGORY_ICONS[c.category] || '📢'} ${esc(I18N.cat(c.category, 'en'))} · ${esc(c.area)}${c.urgency === 'high' ? ' · <em>urgent</em>' : ''}</span><small>“${esc(c.transcript)}”</small>`;
    el.classList.remove('hidden');
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    try { const ctx = new (window.AudioContext || window.webkitAudioContext)(); const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.18); } catch (_) {}
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.add('hidden'), 7000);
  }

  async function load() {
    try {
      const data = await api('/api/official/overview?city=' + S.city);
      S.data = data;
      renderStats(data.stats);
      renderClusters(data.clusters);
      renderWardMap(data);
      renderCallbacks(data.callbacks);
      renderComplaints(data.complaints);
      renderPilot(data.pilot);
      if (!S.firstLoad) {
        const fresh = data.complaints.filter(c => !S.seen.has(c.id));
        if (fresh.length) toast(fresh[0]);
      }
      data.complaints.forEach(c => S.seen.add(c.id));
      S.firstLoad = false;
    } catch (err) {
      $('complaints').innerHTML = '<p class="muted">Could not load data: ' + esc(err.message) + '</p>';
    }
  }

  function initGate() {
    const signedIn = store.get('raise.official') === '1';
    document.getElementById('gate').classList.toggle('hidden', signedIn);
    $('offLogout').classList.toggle('hidden', !signedIn);
    $('gateForm').onsubmit = async e => {
      e.preventDefault();
      $('gErr').textContent = '';
      try {
        await api('/api/official/login', { user: $('gUser').value, password: $('gPass').value });
        store.set('raise.official', '1');
        $('gate').classList.add('hidden');
        $('offLogout').classList.remove('hidden');
      } catch (_) { $('gErr').textContent = 'Wrong user ID or password.'; }
    };
    const signOut = e => { e.preventDefault(); Voice.hush && Voice.hush(); store.set('raise.official', ''); location.href = '/'; };
    $('offSignOut').onclick = signOut;
    $('offLogout').onclick = signOut;
  }

  async function init() {
    initGate();
    S.config = await api('/api/config');
    Voice.init(S.config);
    const sel = $('city');
    Object.entries(S.config.cities).forEach(([k, c]) => {
      const o = document.createElement('option');
      o.value = k; o.textContent = c.name + (c.live ? ' district' : ' · coming soon');
      if (k === S.city) o.selected = true;
      sel.appendChild(o);
    });
    const more = document.createElement('option'); more.disabled = true; more.value = ''; more.textContent = 'Other cities coming soon'; sel.appendChild(more);
    sel.onchange = () => { const c = S.config.cities[sel.value]; if (c && !c.live) { $('answer').textContent = c.name + ' is coming soon. Raise is live in Chennai for now.'; sel.value = S.city; return; } S.city = sel.value; S.area = null; $('areaChip').classList.add('hidden'); store.set('raise.off.city', S.city); S.firstLoad = true; S.seen.clear(); $('briefText').textContent = ''; $('answer').textContent = ''; load(); };
    if (S.lang !== 'en') S.lang = 'en'; // other languages are 'Coming soon' in the official console
    $('lang').value = S.lang;
    $('lang').onchange = () => { S.lang = $('lang').value; store.set('raise.off.lang', S.lang); };
    $('playBrief').onclick = playBrief;
    $('askMic').onclick = askByVoice;
    $('askForm').onsubmit = e => { e.preventDefault(); ask($('askInput').value.trim()); };
    $('filters').querySelectorAll('button').forEach(b => {
      b.onclick = () => {
        $('filters').querySelectorAll('button').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        S.filter = b.dataset.f;
        if (S.data) renderComplaints(S.data.complaints);
      };
    });
    S.date = { mode: 'all' };
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    $('dateFrom').max = $('dateTo').max = today;
    $('dateFilters').querySelectorAll('button').forEach(b => {
      b.onclick = () => {
        $('dateFilters').querySelectorAll('button').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        S.date.mode = b.dataset.d;
        show('dateCustom', S.date.mode === 'custom');
        if (S.date.mode === 'custom' && !$('dateTo').value) { $('dateTo').value = today; S.date.to = today; }
        if (S.data) renderComplaints(S.data.complaints);
      };
    });
    ['dateFrom', 'dateTo'].forEach(id => { $(id).onchange = () => {
      S.date.from = $('dateFrom').value; S.date.to = $('dateTo').value;
      if (S.date.from && S.date.to && S.date.from > S.date.to) { S.date.to = S.date.from; $('dateTo').value = S.date.from; }
      if (S.data) renderComplaints(S.data.complaints);
    }; });
    $('areaChipX').onclick = () => setArea(null);
    fitSelect($('city')); fitSelect($('lang'));
    $('city').addEventListener('change', () => fitSelect($('city')));
    $('lang').addEventListener('change', () => fitSelect($('lang')));

    await load();
    setInterval(load, 5000); // new citizen complaints appear live
  }

  init();
})();

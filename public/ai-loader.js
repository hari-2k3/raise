// AI loader: a rotating dot globe with a step list that moves on while the AI works.
// Usage: const l = AILoader.mount(el, { title, steps }); ... await l.done(); (keeps it up at least `min` ms)
(function () {
  function sphere(n) {
    const pts = [], g = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), t = g * i;
      pts.push([Math.cos(t) * r, y, Math.sin(t) * r]);
    }
    return pts;
  }

  function mount(el, opts) {
    const o = Object.assign({ title: 'Working on it', steps: ['Thinking…'], every: 750, min: 1400 }, opts || {});
    const started = Date.now();
    el.innerHTML = '';
    el.classList.add('ai-loader');
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');

    const cv = document.createElement('canvas');
    cv.className = 'ai-globe';
    const side = document.createElement('div');
    side.className = 'ai-side';
    const h = document.createElement('div');
    h.className = 'ai-title';
    h.textContent = o.title;
    const list = document.createElement('ol');
    list.className = 'ai-steps';
    o.steps.forEach((s, i) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="ai-n">' + (i + 1) + '</span><span class="ai-t"></span>';
      li.lastChild.textContent = s;
      list.appendChild(li);
    });
    const win = document.createElement('div');
    win.className = 'ai-win';
    win.appendChild(list);
    side.append(h, win);
    el.append(cv, side);

    // Globe
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 92;
    cv.width = cv.height = size * dpr;
    cv.style.width = cv.style.height = size + 'px';
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);
    const pts = sphere(260);
    const color = getComputedStyle(el).color || '#fff';
    const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let a = 0, raf = 0;
    function draw() {
      ctx.clearRect(0, 0, size, size);
      const c = Math.cos(a), s = Math.sin(a), tilt = 0.35, ct = Math.cos(tilt), st = Math.sin(tilt);
      const R = size * 0.44;
      ctx.fillStyle = color;
      for (const [x, y, z] of pts) {
        const x1 = x * c + z * s, z1 = -x * s + z * c;
        const y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;
        const d = (z2 + 1) / 2; // 0 back, 1 front
        ctx.globalAlpha = 0.15 + d * 0.85;
        ctx.beginPath();
        ctx.arc(size / 2 + x1 * R, size / 2 + y2 * R, 0.5 + d * 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      a += 0.012;
      if (!still) raf = requestAnimationFrame(draw);
    }
    draw();

    // Steps: move on one by one, then stay on the last until done
    let cur = 0;
    const items = [...list.children];
    function show() {
      items.forEach((li, i) => {
        li.className = i === cur ? 'now' : (Math.abs(i - cur) === 1 ? 'near' : 'far');
      });
      list.style.transform = 'translateY(' + (-(cur - 1) * 30) + 'px)';
    }
    show();
    const timer = setInterval(() => { if (cur < items.length - 1) { cur++; show(); } }, o.every);

    function stop() { clearInterval(timer); cancelAnimationFrame(raf); el.classList.remove('ai-loader'); el.removeAttribute('role'); el.innerHTML = ''; }
    return {
      stop,
      // Wait until the loader has been visible for `min` ms (so it never just flashes), then remove it.
      done: () => new Promise(res => setTimeout(() => { stop(); res(); }, Math.max(0, o.min - (Date.now() - started))))
    };
  }

  window.AILoader = { mount };
})();

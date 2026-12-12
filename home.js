// The home page: the logo drawing itself and flying into the top bar, Get started gliding into the top bar, the film animations (only while on screen), the Bot crew, the film dialog,
// the dark top bar over dark sections and the user data with your Tailscale key.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The logo draws itself: the green dot runs ahead of the line's tip at the same distance all the way (45 degrees on the ring) and stops where it sits in the finished logo.
  const mark = document.querySelector('[data-mark]');
  if (mark && !reduce) {
    const arc = mark.querySelector('[data-arc]'), dot = mark.querySelector('[data-dot]');
    const L = arc.getTotalLength(), C = { x: 253, y: 255 }, R = 111, FROM = 137, SWEEP = 250, LEAD = 45; // degrees on screen, the line runs counter-clockwise
    const ease = t => 1 - Math.pow(1 - t, 6); // fast start, long soft landing
    const T0 = 0, T1 = 1800, t0 = performance.now();
    const place = p => {
      const a = (FROM - SWEEP * p - LEAD) * Math.PI / 180;
      dot.setAttribute('cx', C.x + R * Math.cos(a)); dot.setAttribute('cy', C.y + R * Math.sin(a));
      arc.style.strokeDashoffset = L * (1 - p);
    };
    arc.style.strokeDasharray = L; place(0);
    (function frame(now) {
      const t = now - t0;
      if (t >= T0 + T1) { arc.style.strokeDasharray = ''; arc.style.strokeDashoffset = ''; dot.setAttribute('cx', 150); dot.setAttribute('cy', 213); return; }
      place(t < T0 ? 0 : ease((t - T0) / T1));
      requestAnimationFrame(frame);
    })(t0);
  }

  // The logo and the word next to it fly up into the top bar as the page scrolls: scroll-linked, with a little damping so they glide.
  const bar = document.getElementById('top'), barLogo = bar && bar.querySelector('.logo');
  const parts = barLogo ? [['[data-mark]', '.logo img', false], ['[data-word]', '.logo span', true]].map(([from, to, text]) => ({ from: document.querySelector(from), to: bar.querySelector(to), text })).filter(x => x.from && x.to) : [];
  if (parts.length) {
    for (const x of parts) { x.fw = x.from.cloneNode(true); x.fw.removeAttribute('data-mark'); x.fw.removeAttribute('data-word'); x.fw.classList.add('fw'); const ca = x.fw.querySelector('[data-arc]'), cd = x.fw.querySelector('[data-dot]'); if (ca) { ca.style.strokeDasharray = ''; ca.style.strokeDashoffset = ''; } if (cd) { cd.setAttribute('cx', 150); cd.setAttribute('cy', 213); } // the flying copy is always the finished logo
    x.fw.setAttribute('aria-hidden', 'true'); document.body.append(x.fw); }
    let p = 0, goal = 0, raf = 0, dist = 1;
    const ls = cs => parseFloat(cs.letterSpacing) / parseFloat(cs.fontSize) || 0;
    const measure = () => {
      for (const x of parts) {
        const s = x.from.getBoundingClientRect(), t = x.to.getBoundingClientRect();
        x.S = { x: s.left, y: s.top + scrollY + s.height / 2, w: s.width, h: s.height };
        x.T = { x: t.left, y: t.top + t.height / 2, w: t.width, h: t.height };
        if (x.text) { const a = getComputedStyle(x.from), b = getComputedStyle(x.to); x.S.f = parseFloat(a.fontSize); x.T.f = parseFloat(b.fontSize); x.S.ls = ls(a); x.T.ls = ls(b); }
      }
      dist = Math.max(1, parts[0].S.y - parts[0].T.y); window.tdLogoEnd = dist; update();
    };
    const draw = () => {
      const landed = p > .999, home = p < .001, m = (u, v) => u + (v - u) * p;
      for (const x of parts) {
        const { S, T, fw } = x;
        if (x.text) { fw.style.fontSize = m(S.f, T.f) + 'px'; fw.style.letterSpacing = m(S.ls, T.ls) + 'em'; }
        else { fw.style.width = m(S.w, T.w) + 'px'; fw.style.height = m(S.h, T.h) + 'px'; }
        fw.style.transform = `translate(${m(S.x, T.x)}px, ${m(S.y, T.y)}px) translateY(-50%)`;
        fw.style.visibility = landed || home ? 'hidden' : 'visible';
        x.from.style.visibility = home ? '' : 'hidden';
      }
      bar.classList.toggle('wordwait', !landed);
    };
    const tick = () => {
      p += (goal - p) * (reduce ? 1 : .2);
      if (Math.abs(goal - p) < .0005) p = goal;
      draw(); raf = p === goal ? 0 : requestAnimationFrame(tick);
    };
    function update() {
      // A page that loads scrolled down starts with the logo in the bar (site.js: tdAtRest), it only flies while scrolling.
      if (window.tdAtRest && tdAtRest()) { p = goal = 1; if (raf) { cancelAnimationFrame(raf); raf = 0; } draw(); return; }
      goal = Math.min(1, Math.max(0, scrollY / dist)); if (!raf) raf = requestAnimationFrame(tick);
    }
    measure();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', measure);
    document.fonts && document.fonts.ready.then(measure);
  }

  // The hero's download button gliding into the top bar lives in site.js (every page with [data-glide]).

  // Phones (portrait, narrow) get the vertical cut of the film and of its two animations.
  const phone = matchMedia('(max-width: 640px) and (orientation: portrait)').matches;
  if (phone) document.querySelectorAll('[data-anim-v]').forEach(f => { f.dataset.anim = f.dataset.animV; f.dataset.still = f.dataset.stillV || ''; f.classList.add('v'); });

  // The film's animations run in frames, only while they are on screen (they loop by themselves).
  // They loop for good, so each has a Pause button (WCAG 2.2.2: moving content longer than 5 s can be paused). With
  // reduced motion they start paused on their still (data-still: the moment that shows how it ends, in s); Play goes on.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PAUSE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  const PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>';
  const frameOf = f => f.querySelector('iframe');
  const showPaused = f => { const b = f.querySelector('.anim-pause'); b.innerHTML = f.paused ? PLAY : PAUSE; b.setAttribute('aria-label', (f.paused ? 'Play' : 'Pause') + ' the animation'); };
  const io = new IntersectionObserver(es => es.forEach(e => {
    const f = e.target;
    if (e.isIntersecting && !frameOf(f)) {
      const i = document.createElement('iframe');
      i.src = f.paused && f.dataset.still ? f.dataset.anim + (f.dataset.anim.includes('?') ? '&' : '?') + 't=' + f.dataset.still : f.dataset.anim;
      i.title = f.dataset.title || 'Animation'; i.tabIndex = -1;
      i.addEventListener('tdpause', ev => { f.paused = ev.detail; showPaused(f); });
      i.addEventListener('load', () => { if (f.paused) i.contentWindow.setPaused?.(true); });
      f.prepend(i);
    }
    else if (!e.isIntersecting && frameOf(f)) frameOf(f).remove();
  }), { rootMargin: '200px 0px' });
  document.querySelectorAll('[data-anim]').forEach(f => {
    f.paused = still;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'anim-pause';
    b.addEventListener('click', () => { f.paused = !f.paused; showPaused(f); frameOf(f)?.contentWindow?.setPaused?.(f.paused); });
    f.append(b); showPaused(f);
    io.observe(f);
  });

  // The Bot crew: the ring heads from the film.
  const crew = document.getElementById('crew');
  if (crew && window.BOTDATA) ['bookkeeper', 'release', 'inbox', 'support', 'errors', 'social', 'sales', 'assistant'].forEach(id => {
    const b = BOTDATA.bots.find(x => x.id === id); if (!b) return;
    const d = document.createElement('div'); d.className = 'mate';
    d.innerHTML = `<span class="f" aria-hidden="true">${BOTDATA.dirs['a-ring'][id].replace('<svg ', '<svg class="bot" ')}</span><b></b><span></span>`;
    d.querySelector('b').textContent = b.name; d.querySelector('span:last-child').textContent = b.job;
    crew.append(d);
  });

  // The film in a dialog: the YouTube video (privacy-enhanced mode), loaded only when someone asks to watch it.
  const film = document.getElementById('film'), yt = film.querySelector('iframe');
  document.querySelectorAll('[data-film]').forEach(btn => btn.addEventListener('click', e => { e.stopPropagation(); yt.src = yt.dataset.src; film.showModal(); }));
  film.querySelector('[data-close]').addEventListener('click', () => film.close());
  film.addEventListener('click', e => { if (e.target === film) film.close(); });
  film.addEventListener('close', () => { yt.src = 'about:blank'; });

  // Your own server: the Tailscale key goes into the user data here in the page, nowhere else.
})();

// Scroll hint arrow: scrolls one screen down, hides once the page has moved.
(() => {
  const b = document.querySelector('[data-down]'); if (!b) return;
  // The arrow scrolls until the logo and the download button have both landed in the top bar (the menu shows then),
  // at least most of a screen.
  b.addEventListener('click', () => {
    const end = Math.max(window.tdLogoEnd || 0, window.tdGlideEnd ? window.tdGlideEnd() : 0) + 8;
    window.scrollTo({ top: Math.max(end, Math.round(innerHeight * .85)), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  const t = () => b.classList.toggle('gone', scrollY > 40);
  addEventListener('scroll', t, { passive: true }); t();
})();

// Motion for the bar's links only from now on: the first paint is already the right state, so nothing fades on load.
(() => {
  const bar = document.getElementById('top'); if (!bar) return;
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add('anim'))));
})();

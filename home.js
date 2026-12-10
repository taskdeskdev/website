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
      dist = Math.max(1, parts[0].S.y - parts[0].T.y); update();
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
    function update() { goal = Math.min(1, Math.max(0, scrollY / dist)); if (!raf) raf = requestAnimationFrame(tick); }
    measure();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', measure);
    document.fonts && document.fonts.ready.then(measure);
  }

  // Get started glides into the top bar, never over the page's text:
  // 1. while the hero's button scrolls up to the bar, it shrinks to the bar button's size inside its own outline (so it covers less, never more);
  // 2. once it sits in the bar's line it stays there and, as the page scrolls on, slides right into the bar's own Get started slot.
  // GitHub makes room in step, and the bar's items the button passes fade out under it. Scroll-linked both ways along the same path.
  const hero = document.querySelector('.hero2 .cta .btn-primary');
  const slot = bar && bar.querySelector('.btn-primary'), gh = bar && bar.querySelector('.gh');
  if (bar && hero && slot) {
    const home = hero.closest('.hero2'), fly = hero.cloneNode(true);
    fly.classList.add('cta-fly'); fly.setAttribute('aria-hidden', 'true'); fly.tabIndex = -1; fly.style.visibility = 'hidden';
    home.append(fly);
    const passed = [...bar.querySelectorAll('.logo, nav a'), gh].filter(Boolean);
    if (gh) gh.style.transition = 'background .15s';
    const SHRINK = 160; // px of scroll before the bar's line in which the button shrinks
    let S, T, O, cy, s1, dist, anchor, shift = 0, p = 0, goal = 0, raf = 0;
    const box = (el, y) => { const r = el.getBoundingClientRect(), c = getComputedStyle(el); return { x: r.left, y: r.top + y, w: r.width, h: r.height, f: parseFloat(c.fontSize), pad: parseFloat(c.paddingLeft), r: parseFloat(c.borderTopLeftRadius) }; };
    const measure = () => {
      S = box(hero, scrollY); // in the page
      const b = bar.getBoundingClientRect(); T = box(slot, -b.top); // in the bar, once it is stuck at the top
      const o = home.getBoundingClientRect(); O = { x: o.left, y: o.top + scrollY };
      cy = T.y + T.h / 2;
      s1 = S.y + S.h / 2 - cy; // the scroll at which the hero's button reaches the bar's line
      anchor = S.w > T.w ? Math.min(1, Math.max(0, (T.x - S.x) / (S.w - T.w))) : 0; // shrink toward the side the slot is on
      dist = Math.min(280, Math.max(140, Math.abs(T.x - (S.x + (S.w - T.w) * anchor)) * .8));
      // GitHub moves left as the button comes in; on narrow phones it sits in the button's place instead and fades out under it.
      shift = gh && getComputedStyle(gh).position === 'absolute' ? 0 : slot.offsetWidth + (parseFloat(getComputedStyle(slot.parentNode).columnGap) || 0);
      bar.style.setProperty('--gh-shift', shift + 'px');
      update();
    };
    const overlap = (a, el) => {
      const r = el.getBoundingClientRect(), pad = 10;
      const ox = Math.min(a.x + a.w + pad, r.right) - Math.max(a.x - pad, r.left), oy = Math.min(a.y + a.h, r.bottom) - Math.max(a.y, r.top);
      return ox > 0 && oy > 0 && r.width ? Math.min(1, ox / r.width) * Math.min(1, oy / r.height) : 0;
    };
    const lerp = (u, v, t) => u + (v - u) * t;
    const draw = () => {
      const y = scrollY, k = Math.min(1, Math.max(0, (y - s1 + SHRINK) / SHRINK)), pinned = y >= s1, landed = p > .999;
      const w = lerp(S.w, T.w, k), h = lerp(S.h, T.h, k);
      const x = lerp(S.x + (S.w - w) * anchor, T.x, p);
      const flying = (k > 0 || p > .001) && !landed;
      // Before the bar's line the copy sits in the page (absolute: it scrolls with the page itself), after it in the bar (fixed).
      const top = pinned ? cy - h / 2 : S.y + (S.h - h) / 2 - y;
      if (flying) Object.assign(fly.style, {
        visibility: 'visible', position: pinned ? 'fixed' : 'absolute',
        width: w + 'px', height: h + 'px', fontSize: lerp(S.f, T.f, k) + 'px', paddingLeft: lerp(S.pad, T.pad, k) + 'px', paddingRight: lerp(S.pad, T.pad, k) + 'px', borderRadius: lerp(S.r, T.r, k) + 'px',
        transform: pinned ? `translate(${x}px, ${top}px)` : `translate(${x - O.x}px, ${top + y - O.y}px)`
      });
      else fly.style.visibility = 'hidden';
      hero.style.visibility = flying || pinned ? 'hidden' : '';
      bar.classList.toggle('cta-seen', !landed);
      if (gh) gh.style.transform = `translateX(${shift * (1 - p)}px)`;
      // The button never covers the bar's words: what it passes fades out under it.
      const on = flying && top < bar.offsetHeight ? { x, y: top, w, h } : null;
      for (const el of passed) { const o = on ? overlap(on, el) : 0; el.style.opacity = o ? 1 - Math.min(1, o * 2.5) : ''; }
    };
    // The slide never runs ahead of the page and never lags far behind it: on the way back it follows the scroll exactly
    // (so it is home, under the hero's spot, before it leaves the bar's line and moves down again, the same path as on the way in),
    // on the way in it eases but stays within a short distance of where the scroll says it should be.
    const LAG = .25;
    const bound = () => { p = Math.min(goal, Math.max(goal - LAG, p)); };
    const tick = () => {
      p += (goal - p) * (reduce ? 1 : .2);
      if (Math.abs(goal - p) < .0005) p = goal;
      bound(); draw(); raf = p === goal ? 0 : requestAnimationFrame(tick);
    };
    function update() { goal = Math.min(1, Math.max(0, (scrollY - s1) / dist)); bound(); if (!raf && p !== goal) raf = requestAnimationFrame(tick); draw(); }
    measure();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', measure);
    document.fonts && document.fonts.ready.then(measure);
  }

  // Phones (portrait, narrow) get the vertical cut of the film and of its two animations.
  const phone = matchMedia('(max-width: 640px) and (orientation: portrait)').matches;
  if (phone) document.querySelectorAll('[data-anim-v]').forEach(f => { f.dataset.anim = f.dataset.animV; f.classList.add('v'); });

  // The film's animations run in frames, only while they are on screen (they loop by themselves).
  const io = new IntersectionObserver(es => es.forEach(e => {
    const f = e.target;
    if (e.isIntersecting && !f.firstChild) { const i = document.createElement('iframe'); i.src = f.dataset.anim; i.title = f.dataset.title || 'Animation'; i.tabIndex = -1; f.append(i); }
    else if (!e.isIntersecting && f.firstChild) f.firstChild.remove();
  }), { rootMargin: '200px 0px' });
  document.querySelectorAll('[data-anim]').forEach(f => io.observe(f));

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
  b.addEventListener('click', () => window.scrollBy({ top: Math.round(innerHeight * .85), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  const t = () => b.classList.toggle('gone', scrollY > 40);
  addEventListener('scroll', t, { passive: true }); t();
})();

// Motion for the bar's links only from now on: the first paint is already the right state, so nothing fades on load.
(() => {
  const bar = document.getElementById('top'); if (!bar) return;
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add('anim'))));
})();

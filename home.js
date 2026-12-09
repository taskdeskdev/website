// The home page: the film animations (only while on screen), the Bot crew, the film dialog,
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

  // The word next to the big logo flies up into the top bar as the page scrolls: scroll-linked, with a little damping so it glides.
  const word = document.querySelector('[data-word]'), bar = document.getElementById('top'), barWord = bar && bar.querySelector('.logo span');
  if (word && barWord) {
    const fw = word.cloneNode(true); fw.removeAttribute('data-word'); fw.className = 'fw'; fw.setAttribute('aria-hidden', 'true'); document.body.append(fw);
    let S, T, p = 0, goal = 0, raf = 0;
    const measure = () => {
      word.style.visibility = ''; bar.classList.remove('wordwait'); barWord.style.visibility = 'hidden';
      const ws = word.getBoundingClientRect(), wt = barWord.getBoundingClientRect(), cs = getComputedStyle(word), ct = getComputedStyle(barWord);
      S = { x: ws.left, y: ws.top + scrollY + ws.height / 2, f: parseFloat(cs.fontSize), ls: parseFloat(cs.letterSpacing) / parseFloat(cs.fontSize) };
      T = { x: wt.left, y: wt.top + wt.height / 2, f: parseFloat(ct.fontSize), ls: parseFloat(ct.letterSpacing) / parseFloat(ct.fontSize) };
      barWord.style.visibility = '';
      fw.style.letterSpacing = ''; update();
    };
    const draw = () => {
      const x = S.x + (T.x - S.x) * p, y = S.y + (T.y - S.y) * p, f = S.f + (T.f - S.f) * p;
      fw.style.fontSize = f + 'px'; fw.style.letterSpacing = (S.ls + (T.ls - S.ls) * p) + 'em';
      fw.style.transform = `translate(${x}px, ${y}px) translateY(-50%)`;
      const landed = p > .999, home = p < .001;
      fw.style.visibility = landed || home ? 'hidden' : 'visible';
      word.style.visibility = home ? '' : 'hidden';
      bar.classList.toggle('wordwait', !landed);
    };
    const tick = () => {
      p += (goal - p) * (reduce ? 1 : .2);
      if (Math.abs(goal - p) < .0005) p = goal;
      draw(); raf = p === goal ? 0 : requestAnimationFrame(tick);
    };
    function update() { goal = Math.min(1, Math.max(0, scrollY / Math.max(1, S.y - T.y))); if (!raf) raf = requestAnimationFrame(tick); }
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

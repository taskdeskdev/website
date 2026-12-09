// The home page: the film animations (only while on screen), the Bot crew, the film dialog,
// the dark top bar over dark sections and the user data with your Tailscale key.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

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

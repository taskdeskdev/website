// Shared stage: a 1080x1920 (portrait) composition scaled to the window, looping, seekable (window.seek(t), window.DURATION).
// ?t=5 freezes at 5 s (paused: Play goes on from there). Click pauses, and so does setPaused(true).
window.clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
window.P = (t, a, b) => clamp((t - a) / (b - a));
window.lerp = (a, b, x) => a + (b - a) * x;
window.eo = x => 1 - Math.pow(1 - x, 3);
window.eo5 = x => 1 - Math.pow(1 - x, 5);
window.eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
window.back = x => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
window.rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
window.typed = (s, t, start, cps) => s.slice(0, Math.floor(clamp((t - start) * cps, 0, s.length)));
window.el = (parent, cls, html, tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; parent.appendChild(e); return e; };
window.css = (e, o) => { for (const k in o) e.style[k] = o[k]; };
window.TICK = (c = '#4ade80', w = 3.4) => `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5l5 5L19.5 6.5"/></svg>`;
window.clock = min => { const h = Math.floor(min / 60), m = Math.floor(min % 60); return `${h}:${String(m).padStart(2, '0')}`; };
window.dur = s => { s = Math.round(s); if (s < 60) return `${s} s`; const m = Math.floor(s / 60); if (m < 60) return `${m} min`; return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
window.stage = document.getElementById('stage');
window.startStage = (render, D) => {
  window.DURATION = D;
  const fit = () => { const W = innerWidth, H = innerHeight, s = Math.min(W / 1080, H / 1920);
    stage.style.transform = `translate(${(W - 1080 * s) / 2}px,${(H - 1920 * s) / 2}px) scale(${s})`; };
  addEventListener('resize', fit); fit();
  const q = new URLSearchParams(location.search);
  // Reduced motion: no loop, the last scene stands still (the verdict, the morning), paused: Play goes on from there.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.max(0, D - 0.5) : null;
  let frozen = q.has('t') ? +q.get('t') : still, paused = frozen != null, t0 = performance.now(), pt = 0;
  window.seek = t => { frozen = t; render(t); };
  // Pause and play, from a click here or from the page around the frame (home.js: its Pause button, WCAG 2.2.2).
  // Playing on from a still (?t=) goes on from that moment. The frame tells the page, so its button shows the same.
  window.setPaused = p => {
    if (p === paused) return;
    if (!p && frozen != null) { pt = frozen; frozen = null; }
    paused = p;
    if (!paused) t0 = performance.now() - pt * 1000;
    if (window.frameElement) frameElement.dispatchEvent(new CustomEvent('tdpause', { detail: paused }));
  };
  addEventListener('click', () => setPaused(!paused));
  const loop = now => {
    if (frozen != null) render(frozen);
    else if (!paused) { pt = ((now - t0) / 1000) % D; render(pt); }
    requestAnimationFrame(loop);
  };
  window.ready = document.fonts.ready;
  render(0); requestAnimationFrame(loop);
};

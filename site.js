// Shared by every page: the top bar (its line once the page scrolls, dark over dark sections), the GitHub stars,
// the Copy buttons and the reveal of [data-in] parts.
(function () {
  var top = document.getElementById('top');
  var darks = [].slice.call(document.querySelectorAll('.dk'));
  if (top) {
    var on = function () {
      top.classList.toggle('scrolled', scrollY > 4);
      top.classList.toggle('ondark', darks.some(function (d) { var r = d.getBoundingClientRect(); return r.top <= 30 && r.bottom > 30; }));
    };
    addEventListener('scroll', on, { passive: true }); on();
  }
  // The star count comes from stars.json, which the site's deploy writes (no request from your browser to GitHub).
  var stars = document.querySelectorAll('[data-stars]');
  if (stars.length) fetch('stars.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || !(j.stars > 0)) return;
    var n = j.stars >= 1000 ? (j.stars / 1000).toFixed(j.stars >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(j.stars);
    stars.forEach(function (s) { s.textContent = n; s.hidden = false; });
  }).catch(function () {});
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var text = document.querySelector(b.dataset.copy).textContent;
      navigator.clipboard.writeText(text).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1600); },
        function () { b.textContent = /Mac/.test(navigator.platform) ? 'Press ⌘C' : 'Press Ctrl+C'; });
    });
  });
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-in]').forEach(function (el) { el.classList.add('pre'); io.observe(el); });
  }
})();

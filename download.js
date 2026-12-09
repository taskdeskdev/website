// The download page: stable files live on the release `desktop` (fixed links). Beta files are on the build the
// pointer release `desktop-beta` names (`<!-- desktop: desktop-v… -->`); read from GitHub's public API.
(function () {
  var REPO = 'https://github.com/taskdeskdev/taskdesk/releases';
  var STABLE = REPO + '/download/desktop/';
  var NOTE = { stable: 'The version most people use. Updates itself.', beta: 'New features a few days before stable. Updates itself to every beta.' };
  var ua = navigator.userAgent || '', pf = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  var os = /Win/i.test(pf + ua) ? 'windows' : /Mac/i.test(pf + ua) && !(navigator.maxTouchPoints > 1) ? 'mac' : /Linux|X11|CrOS/i.test(pf + ua) && !/Android/i.test(ua) ? 'linux' : '';
  var arm = /aarch64|arm64|armv8/i.test(ua + ' ' + pf);
  if (os) {
    var card = document.querySelector('[data-os="' + os + '"]');
    card.classList.add('me');
    card.parentNode.insertBefore(card, card.parentNode.firstChild);
    if (os === 'linux' && arm) card.querySelector('.dl-btn').setAttribute('data-file', 'Taskdesk-aarch64.AppImage');
  }
  var beta = null;
  function set(base, rel) {
    document.querySelectorAll('[data-file]').forEach(function (a) { a.href = base + a.getAttribute('data-file'); });
    document.querySelectorAll('[data-rel]').forEach(function (a) { a.href = rel; });
  }
  function pick(ch) {
    document.querySelectorAll('[data-chan]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-chan') === ch)); });
    document.querySelector('[data-chan-note]').textContent = NOTE[ch];
    if (ch === 'stable') return set(STABLE, REPO + '/tag/desktop');
    if (beta) return set(REPO + '/download/' + beta + '/', REPO + '/tag/' + beta);
    set(STABLE, REPO + '/tag/desktop-beta');
    fetch('https://api.github.com/repos/taskdeskdev/taskdesk/releases/tags/desktop-beta')
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var m = /<!--\s*desktop:\s*(desktop-v[\d.]+)\s*-->/.exec(j.body || '');
        if (!m) throw new Error('no pointer');
        beta = m[1];
        if (document.querySelector('[data-chan="beta"]').getAttribute('aria-selected') === 'true') pick('beta');
      })
      .catch(function () {
        document.querySelectorAll('[data-file]').forEach(function (a) { a.href = REPO + '/tag/desktop-beta'; });
      });
  }
  document.querySelectorAll('[data-chan]').forEach(function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-chan')); }); });
  pick(/[?&]channel=beta/.test(location.search) ? 'beta' : 'stable');
})();

// The download page: every way to get Taskdesk in one place. Stable files live on the release `desktop` (fixed links);
// beta files on the build the pointer release `desktop-beta` names (GitHub's public API). The channel colours the page.
(function () {
  var REPO = 'https://github.com/taskdeskdev/taskdesk/releases';
  var API = 'https://api.github.com/repos/taskdeskdev/taskdesk/releases/tags/';
  var ua = navigator.userAgent || '', pf = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  var touch = navigator.maxTouchPoints > 1;
  var os = /iPhone|iPad|iPod/i.test(ua) || (/Mac/.test(pf) && touch) ? 'ios' : /Android/i.test(ua) ? 'android'
    : /Win/i.test(pf + ua) ? 'windows' : /Mac/i.test(pf + ua) ? 'mac' : /Linux|X11|CrOS/i.test(pf + ua) ? 'linux' : '';
  var arm = /aarch64|arm64|armv8/i.test(ua + ' ' + pf);
  var chan = 'stable', info = {};

  if (os) {
    var sec = document.querySelector('.dl-os[data-os="' + os + '"]');
    sec.classList.add('me');
    sec.parentNode.insertBefore(sec, sec.parentNode.firstChild);
  }

  function cmds() {
    var b = chan === 'beta';
    return {
      mac: ['curl -fsSL https://taskdesk.dev/app.sh | ' + (b ? 'TASKDESK_CHANNEL=beta ' : '') + 'sh', 'Installs the app into Applications and opens it.'],
      linux: ['curl -fsSL https://taskdesk.dev/app.sh | ' + (b ? 'TASKDESK_CHANNEL=beta ' : '') + 'sh', 'Uses apt or dnf when it can (asks for your password), else the AppImage.'],
      windows: [(b ? "$env:TASKDESK_CHANNEL='beta'; " : '') + 'irm https://taskdesk.dev/app.ps1 | iex', 'In PowerShell. Installs the app and opens it.', 1],
      server: ['curl -fsSL https://taskdesk.dev/install.sh | sudo ' + (b ? 'TASKDESK_UPDATE_CHANNEL=beta ' : '') + 'bash', 'On a fresh Ubuntu server, so agents work while your laptop sleeps. <a href="deploy.html">More about your own server</a>']
    };
  }
  var tab = os === 'windows' ? 'windows' : os === 'linux' ? 'linux' : 'mac';
  var code = document.querySelector('[data-cmd]');
  function showCmd() {
    var c = cmds()[tab];
    document.querySelectorAll('[data-t]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-t') === tab)); });
    code.textContent = c[0];
    code.classList.toggle('ps', !!c[2]);
    document.querySelector('[data-cmd-note]').innerHTML = c[1];
  }
  function ago(t) {
    var m = Math.round((Date.now() - Date.parse(t)) / 60000);
    if (m < 60) return m <= 1 ? 'a minute ago' : m + ' minutes ago';
    var h = Math.round(m / 60); if (h < 48) return h === 1 ? 'an hour ago' : h + ' hours ago';
    return Math.round(h / 24) + ' days ago';
  }
  function apply() {
    var i = info[chan], base = REPO + '/download/' + (chan === 'beta' && i ? i.tag : 'desktop') + '/';
    document.body.classList.toggle('beta', chan === 'beta');
    document.querySelectorAll('[data-file]').forEach(function (a) {
      a.href = base + (arm && a.getAttribute('data-arm') ? a.getAttribute('data-arm') : a.getAttribute('data-file'));
    });
    // Phones have no files here: the store link flips with the channel (App Store for stable, TestFlight for beta).
    document.querySelectorAll('[data-store]').forEach(function (a) {
      a.href = a.getAttribute(chan === 'beta' ? 'data-beta-store' : 'data-store');
      var l = a.querySelector('[data-store-label]');
      if (!l.hasAttribute('data-stable-html')) l.setAttribute('data-stable-html', l.innerHTML);
      l.innerHTML = chan === 'beta' ? l.getAttribute('data-beta-label') : l.getAttribute('data-stable-html');
    });
    var rel = REPO + '/tag/' + (i ? i.tag : 'desktop');
    document.querySelectorAll('[data-rel]').forEach(function (a) { a.href = rel; });
    var note = document.querySelector('[data-chan-note]');
    note.href = rel;
    note.textContent = !i ? '' : (i.ver ? i.ver + ' · ' : '') + (chan === 'beta' ? 'built ' : 'released ') + ago(i.at) + ' ↗';
    showCmd();
  }
  function load(ch) {
    if (info[ch] !== undefined) return;
    info[ch] = null;
    fetch(API + 'desktop-' + ch).then(function (r) { return r.json(); }).then(function (j) {
      var m = /(desktop-v[\d.]+)/.exec(j.body || ''), v = /\(Taskdesk (v[^)\s]+)\)/.exec(j.body || '');
      if (!m) throw new Error('no pointer');
      // The age is the build's own: the pointer keeps the date it was first published, a move only edits its body.
      return fetch(API + m[1]).then(function (r) { return r.json(); }).catch(function () { return {}; }).then(function (b) {
        info[ch] = { tag: m[1], ver: v ? v[1] : '', at: b.published_at || j.published_at };
        if (chan === ch) apply();
      });
    }).catch(function () {
      if (ch === 'beta' && chan === 'beta') { chan = 'stable'; pick('stable'); document.querySelector('[data-chan-note]').textContent = 'Beta is not reachable right now.'; }
    });
  }
  function pick(ch) {
    chan = ch;
    document.querySelectorAll('[data-chan]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-chan') === ch)); });
    if (history.replaceState) history.replaceState(null, '', ch === 'beta' ? '?channel=beta' : location.pathname);
    load(ch); apply();
  }
  document.querySelectorAll('[data-chan]').forEach(function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-chan')); }); });
  document.querySelectorAll('[data-t]').forEach(function (b) { b.addEventListener('click', function () { tab = b.getAttribute('data-t'); showCmd(); }); });
  var btn = document.querySelector('[data-copy-cmd]');
  btn.addEventListener('click', function () {
    navigator.clipboard.writeText(code.textContent).then(function () {
      btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy'; }, 1600);
    });
  });
  pick(/[?&]channel=beta/.test(location.search) ? 'beta' : 'stable');
})();

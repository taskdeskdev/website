// The download page: every way to get Taskdesk in one place. Stable files live on the release `desktop` (fixed links);
// beta files on the build the pointer release `desktop-beta` names (`<!-- desktop: desktop-v… -->`, GitHub's public API).
(function () {
  var REPO = 'https://github.com/taskdeskdev/taskdesk/releases';
  var STABLE = REPO + '/download/desktop/';
  var NOTE = { stable: '', beta: 'New features a few days before stable.' };
  var ua = navigator.userAgent || '', pf = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  var touch = navigator.maxTouchPoints > 1;
  var os = /iPhone|iPad|iPod/i.test(ua) || (/Mac/.test(pf) && touch) ? 'ios' : /Android/i.test(ua) ? 'android'
    : /Win/i.test(pf + ua) ? 'windows' : /Mac/i.test(pf + ua) ? 'mac' : /Linux|X11|CrOS/i.test(pf + ua) ? 'linux' : '';
  var arm = /aarch64|arm64|armv8/i.test(ua + ' ' + pf);
  var chan = 'stable', base = STABLE, beta = null;

  if (os) {
    var card = document.querySelector('[data-os="' + os + '"]');
    card.classList.add('me');
    card.parentNode.insertBefore(card, card.parentNode.firstChild);
  }

  function cmds() {
    var b = chan === 'beta';
    return {
      mac: ['curl -fsSLo /tmp/Taskdesk.dmg ' + base + 'Taskdesk.dmg && hdiutil attach -nobrowse -quiet /tmp/Taskdesk.dmg && ditto /Volumes/Taskdesk/Taskdesk.app /Applications/Taskdesk.app && hdiutil detach -quiet /Volumes/Taskdesk && open -a Taskdesk', 'Installs the app into Applications and opens it.'],
      windows: ['irm ' + base + 'TaskdeskSetup.exe -OutFile $env:TEMP\\TaskdeskSetup.exe; & $env:TEMP\\TaskdeskSetup.exe', 'In PowerShell. Installs the app and opens it.'],
      linux: ['curl -fsSLo ~/Taskdesk.AppImage ' + base + (arm ? 'Taskdesk-aarch64.AppImage' : 'Taskdesk-x86_64.AppImage') + ' && chmod +x ~/Taskdesk.AppImage && ~/Taskdesk.AppImage', 'The AppImage updates itself.'],
      server: ['curl -fsSL https://taskdesk.dev/install.sh | sudo ' + (b ? 'env TASKDESK_UPDATE_CHANNEL=beta ' : '') + 'bash', 'On a fresh Ubuntu or Debian server, so agents work while your laptop sleeps. <a href="deploy.html">More about your own server</a>']
    };
  }
  var tab = os === 'windows' ? 'windows' : os === 'linux' ? 'linux' : 'mac';
  function showCmd() {
    var c = cmds()[tab];
    document.querySelectorAll('[data-t]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-t') === tab)); });
    document.querySelector('[data-cmd]').textContent = c[0];
    document.querySelector('[data-cmd-note]').innerHTML = c[1];
  }
  function apply() {
    document.querySelectorAll('[data-file]').forEach(function (a) {
      a.href = base + (arm && a.getAttribute('data-arm') ? a.getAttribute('data-arm') : a.getAttribute('data-file'));
    });
    document.querySelectorAll('[data-rel]').forEach(function (a) { a.href = chan === 'beta' && beta ? REPO + '/tag/' + beta : REPO + '/tag/desktop'; });
    showCmd();
  }
  function pick(ch) {
    chan = ch;
    document.querySelectorAll('[data-chan]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-chan') === ch)); });
    document.querySelector('[data-chan-note]').textContent = NOTE[ch];
    if (ch === 'stable') { base = STABLE; return apply(); }
    if (beta) { base = REPO + '/download/' + beta + '/'; return apply(); }
    fetch('https://api.github.com/repos/taskdeskdev/taskdesk/releases/tags/desktop-beta')
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var m = /<!--\s*desktop:\s*(desktop-v[\d.]+)\s*-->/.exec(j.body || '');
        if (!m) throw new Error('no pointer');
        beta = m[1];
        if (chan === 'beta') { base = REPO + '/download/' + beta + '/'; apply(); }
      })
      .catch(function () { if (chan === 'beta') { base = STABLE; apply(); document.querySelector('[data-chan-note]').textContent = 'Beta is not reachable right now; these are the stable files.'; } });
  }
  document.querySelectorAll('[data-chan]').forEach(function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-chan')); }); });
  document.querySelectorAll('[data-t]').forEach(function (b) { b.addEventListener('click', function () { tab = b.getAttribute('data-t'); showCmd(); }); });
  var btn = document.querySelector('[data-copy-cmd]');
  btn.addEventListener('click', function () {
    navigator.clipboard.writeText(document.querySelector('[data-cmd]').textContent).then(function () {
      btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy'; }, 1600);
    });
  });
  pick(/[?&]channel=beta/.test(location.search) ? 'beta' : 'stable');
})();

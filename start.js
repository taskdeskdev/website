// Get started on the home page: the one download button for the visitor's own system, the other systems below,
// and the "Set up with my AI agent" prompt. The prompt text lives only here (SETUP_PROMPT).
(function () {
  var SETUP_PROMPT = 'Set up Taskdesk for me: follow https://github.com/taskdeskdev/taskdesk/blob/master/docs/AGENTS-SETUP.md step by step. ' +
    'Install the Taskdesk desktop app for my computer first, open it, and let me connect my AI model account in its welcome tour ' +
    '(I type keys myself, never into this chat). Then stop: the rest of the setup happens inside Taskdesk with its own setup agent. ' +
    'Do every step you can yourself; stop only for my sign-ins, my keys and taps on my devices.';

  var BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  var R = 'https://github.com/taskdeskdev/taskdesk/releases/download/desktop/';
  var ua = navigator.userAgent || '';
  var pf = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  var arm = /aarch64|arm64|armv8/i.test(ua + ' ' + pf);
  var phone = /iPhone|iPad|iPod|Android/i.test(ua) || (/Mac/.test(pf) && navigator.maxTouchPoints > 1);
  var os = phone ? 'phone' : /Win/i.test(pf + ua) ? 'windows' : /Mac/i.test(pf + ua) ? 'mac' : /Linux|X11|CrOS/i.test(pf + ua) ? 'linux' : 'mac';

  // Every download, in the order of the "other platforms" line.
  var ALL = {
    mac: { logo: 'apple', name: 'macOS', label: 'Download for macOS', note: 'Universal .dmg for Apple silicon and Intel', href: R + 'Taskdesk.dmg' },
    windows: { logo: 'windows', name: 'Windows', label: 'Download for Windows', note: 'Connects to your Taskdesk server. Local mode coming.', href: R + 'TaskdeskSetup.exe' },
    linux: { logo: 'linux', name: 'Linux', label: 'Download for Linux', note: 'AppImage. Also as .deb and .rpm below.',
      href: R + (arm ? 'Taskdesk-aarch64.AppImage' : 'Taskdesk-x86_64.AppImage') },
    phone: { logo: 'apple', name: 'Phone', label: 'Get the phone app', note: 'Taskdesk starts on a computer. Open this page there to download it.', href: BASE + 'mobile.html' }
  };
  var LINUX = [
    ['.deb', R + 'taskdesk_amd64.deb'], ['.rpm', R + 'taskdesk-x86_64.rpm'], ['AppImage', R + 'Taskdesk-x86_64.AppImage'],
    ['.deb arm64', R + 'taskdesk_arm64.deb'], ['.rpm arm64', R + 'taskdesk-aarch64.rpm'], ['AppImage arm64', R + 'Taskdesk-aarch64.AppImage']
  ];
  function icon(id) { return '<svg aria-hidden="true"><use href="' + BASE + 'logos.svg#' + id + '"/></svg>'; }

  var me = ALL[os];
  document.querySelectorAll('[data-dl-main]').forEach(function (a) {
    a.href = me.href;
    a.innerHTML = icon(me.logo) + '<span>' + me.label + '</span>';
  });
  document.querySelectorAll('[data-dl-note]').forEach(function (p) { p.textContent = me.note; });
  document.querySelectorAll('[data-dl-others]').forEach(function (p) {
    var parts = [];
    if (os !== 'mac') parts.push('<a href="' + ALL.mac.href + '">macOS</a>');
    if (os !== 'windows') parts.push('<a href="' + ALL.windows.href + '" title="' + ALL.windows.note + '">Windows</a>');
    var links = function (ls) { return ls.map(function (l) { return '<a href="' + l[1] + '">' + l[0].replace(' arm64', '') + '</a>'; }).join(' '); };
    parts.push(os === 'linux' ? 'Linux x64 ' + links(LINUX.slice(0, 3)) + ' · arm64 ' + links(LINUX.slice(3)) : 'Linux ' + links(LINUX.slice(0, 3)));
    parts.push('<a href="' + BASE + 'mobile.html">iPhone and Android</a>');
    p.innerHTML = 'Other platforms: ' + parts.join(' · ');
  });

  // Simple marks of the agents people paste the prompt into (drawn here, no requests to other sites).
  var AGENTS = [
    ['Claude', '<svg viewBox="0 0 24 24" style="color:#D97757"><use href="' + BASE + 'logos.svg#claude"/></svg>'],
    ['ChatGPT / Codex', '<svg viewBox="0 0 24 24" style="fill:none" stroke="currentColor" stroke-width="1.7"><g transform="translate(12 12)">' +
      [0, 60, 120, 180, 240, 300].map(function (r) { return '<rect x="-2.6" y="-9.5" width="5.2" height="10" rx="2.6" transform="rotate(' + r + ')"/>'; }).join('') + '</g></svg>'],
    ['Gemini', '<svg viewBox="0 0 24 24"><defs><linearGradient id="gmg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4285F4"/><stop offset="1" stop-color="#9B72CB"/></linearGradient></defs><path fill="url(#gmg)" d="M12 1.5C12.6 7 17 11.4 22.5 12 17 12.6 12.6 17 12 22.5 11.4 17 7 12.6 1.5 12 7 11.4 11.4 7 12 1.5Z"/></svg>'],
    ['Cursor', '<svg viewBox="0 0 24 24" style="fill:none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 2.5 20.5 7.3v9.4L12 21.5 3.5 16.7V7.3Z"/><path d="M3.5 7.3 12 12l8.5-4.7M12 12v9.5" opacity=".45"/><path d="M12 2.5 20.5 7.3 12 12Z" fill="currentColor" stroke="none"/></svg>'],
    ['Any agent', '<svg viewBox="0 0 24 24"><use href="' + BASE + 'logos.svg#terminal"/></svg>']
  ];
  document.querySelectorAll('[data-agents]').forEach(function (el) {
    el.innerHTML = AGENTS.map(function (a) { return '<span class="ag" title="' + a[0] + '">' + a[1] + '<small>' + a[0] + '</small></span>'; }).join('');
  });

  document.querySelectorAll('[data-prompt]').forEach(function (el) { el.textContent = SETUP_PROMPT; });
  document.querySelectorAll('[data-copy-prompt]').forEach(function (b) {
    var label = b.textContent;
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      navigator.clipboard.writeText(SETUP_PROMPT).then(function () {
        b.textContent = 'Copied'; setTimeout(function () { b.textContent = label; }, 1600);
      }, function () { b.textContent = /Mac/.test(pf) ? 'Press ⌘C' : 'Press Ctrl+C'; });
    });
  });
})();

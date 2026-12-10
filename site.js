// Shared by every page: the top bar (its line once the page scrolls, dark over dark sections), the GitHub stars,
// the Copy buttons and the reveal of [data-in] parts.
(function () {
  var top = document.getElementById('top');
  var darks = [].slice.call(document.querySelectorAll('.dk'));
  if (top) {
    var on = function () {
      top.classList.toggle('scrolled', scrollY > 4);
      top.classList.toggle('ondark', darks.some(function (d) { var r = d.getBoundingClientRect(); return r.top <= 30 && r.bottom > 30; }) || (top.hasAttribute('data-dark-top') && scrollY <= 40));
    };
    addEventListener('scroll', on, { passive: true }); on();
    // Phones: the links move into a menu behind a button (built here, so every page gets it).
    var nav = top.querySelector('nav'), wrap = top.querySelector('.wrap');
    if (nav && wrap) {
      var gh = top.querySelector('.gh');
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'burger'; btn.setAttribute('aria-label', 'Menu'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'menu');
      btn.innerHTML = '<i></i><i></i><i></i>';
      var menu = document.createElement('div');
      menu.className = 'menu'; menu.id = 'menu';
      nav.querySelectorAll('a').forEach(function (a) { menu.appendChild(a.cloneNode(true)); });
      if (gh) { var g = document.createElement('a'); g.href = gh.href; g.textContent = 'GitHub'; menu.appendChild(g); }
      wrap.appendChild(btn); top.appendChild(menu);
      var set = function (open) { top.classList.toggle('open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); };
      btn.addEventListener('click', function () { set(!top.classList.contains('open')); });
      menu.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
      addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
      addEventListener('resize', function () { if (innerWidth > 900) set(false); });
    }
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

// Help bubble bottom right: the support Bot. It answers from Taskdesk's public docs through help.taskdesk.dev (the
// Worker in help/, Claude Haiku), and hands over to a person by email. The conversation stays in this tab only
// (sessionStorage); nothing is stored on the server (privacy.html#support-chat).
(function () {
  var MAIL = 'support@taskdesk.dev'; // private-scan: allow the public support address
  var API = window.TASKDESK_HELP_API || 'https://help.taskdesk.dev/v1/chat';
  var FACE = '<svg viewBox="14 14 152 152" aria-hidden="true"><circle cx="90" cy="94" r="58" fill="#a7f3d0"/><circle cx="90" cy="94" r="58" fill="none" class="sl" stroke-width="13" stroke-linecap="round" stroke-dasharray="252.48 111.95" transform="rotate(-112 90 94)"/><g class="eo"><circle cx="81" cy="90" r="7.5" class="fk"/><circle cx="115" cy="90" r="7.5" class="fk"/></g><g class="ec"><path d="M72.38 89q8.62 7.88 17.25 0" class="sk" fill="none" stroke-width="4.95" stroke-linecap="round"/><path d="M106.38 89q8.62 7.88 17.25 0" class="sk" fill="none" stroke-width="4.95" stroke-linecap="round"/></g><path d="M91.5 115q6.5 6.5 13 0" class="sk" fill="none" stroke-width="4" stroke-linecap="round"/><path d="M38 88A52 52 0 0 1 142 88" class="sl" fill="none" stroke-width="7" stroke-linecap="round" transform="translate(0 -14)"/><rect x="136" y="68" width="16" height="30" rx="8" class="fp sl" stroke-width="5"/><circle cx="36.61" cy="71.34" r="12.5" class="halo" fill="none" stroke="#4ade80" stroke-width="3"/><circle cx="36.61" cy="71.34" r="12.5" class="live"/><g class="zz"><path d="M150 46h11l-11 11h11 M165 31h8l-8 8h8" class="sl" fill="none" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></g><g class="act"><g transform="translate(116 114) scale(1.2)"><g class="ko"><path d="M7 15H57V27A5 5 0 0 0 57 37V49H7V37A5 5 0 0 0 7 27Z" class="fp sl" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 19V45" class="sk" fill="none" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 27H31M15 37H26" class="sk" fill="none" stroke-width="3.59" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M7 15H57V27A5 5 0 0 0 57 37V49H7V37A5 5 0 0 0 7 27Z" class="fp sl" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 19V45" class="sk" fill="none" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 27H31M15 37H26" class="sk" fill="none" stroke-width="3.59" stroke-linecap="round" stroke-linejoin="round"/></g></g></svg>';
  var wrap = document.createElement('div');
  wrap.className = 'helpbot';
  wrap.innerHTML =
    '<div class="hb-card" role="dialog" aria-label="Help" hidden>' +
      '<button type="button" class="hb-x" aria-label="Close (Esc)" title="Close (Esc)">×</button>' +
      '<div class="hb-head"><span class="hb-face bot">' + FACE + '</span><div><b>Support Bot</b><span>Answers from the Taskdesk docs</span></div></div>' +
      '<div class="hb-log" aria-live="polite"></div>' +
      '<form class="hb-ask"><textarea rows="1" maxlength="2000" placeholder="Ask about Taskdesk…" aria-label="Your question"></textarea>' +
        '<button type="submit" class="hb-send" aria-label="Send (Enter)" title="Send (Enter)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>' +
      '<div class="hb-foot"><a class="hb-mail" href="#">Email a person</a><span>·</span><button type="button" class="hb-new">New chat</button></div>' +
    '</div>' +
    '<button type="button" class="hb-dot" aria-label="Need help?" aria-expanded="false"><span class="hb-face bot">' + FACE + '</span></button>';
  document.body.appendChild(wrap);
  var hero = document.getElementById('hero') || document.querySelector('.phero');
  if (hero && 'IntersectionObserver' in window && matchMedia('(max-width: 640px)').matches) {
    new IntersectionObserver(function (es) { wrap.classList.toggle('away', es[0].intersectionRatio > 0.25); }, { threshold: [0, 0.25, 0.5] }).observe(hero);
  }
  var card = wrap.querySelector('.hb-card'), dot = wrap.querySelector('.hb-dot'), log = wrap.querySelector('.hb-log');
  var form = wrap.querySelector('.hb-ask'), box = form.querySelector('textarea'), send = form.querySelector('.hb-send');
  var mail = wrap.querySelector('.hb-mail');
  var HELLO = 'Hey! I am the Taskdesk support Bot. Ask me anything about installing, setting up or using Taskdesk. I answer from the public docs; for anything else a person answers by email.';
  var msgs = [], busy = false;
  try { msgs = JSON.parse(sessionStorage.getItem('hb-chat') || '[]'); } catch (e) {}

  function save() { try { sessionStorage.setItem('hb-chat', JSON.stringify(msgs.slice(-20))); } catch (e) {} }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // A small, safe markdown: paragraphs, lists, `code`, **bold**, [links](https://…). Everything else stays text.
  function inline(s) {
    var parts = s.split(/(`[^`\n]+`)/g);
    return parts.map(function (p) {
      if (/^`[^`]+`$/.test(p)) return '<code>' + esc(p.slice(1, -1)) + '</code>';
      return esc(p)
        .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
        .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
        .replace(/(^|[\s(])(https:\/\/[^\s)<]+[^\s)<.,;:])/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
    }).join('');
  }
  function md(text) {
    var out = [], list = null;
    text.split('\n').forEach(function (line) {
      var m = line.match(/^\s*(?:(\d+)[.)]|[-*•])\s+(.*)/);
      if (m) {
        var kind = m[1] ? 'ol' : 'ul';
        if (!list || list.kind !== kind) { list = { kind: kind, items: [] }; out.push(list); }
        list.items.push(m[2]);
        return;
      }
      if (!line.trim()) { list = null; out.push(null); return; }
      if (list && /^\s{2,}/.test(line)) { list.items[list.items.length - 1] += ' ' + line.trim(); return; }
      list = null;
      var last = out[out.length - 1];
      if (typeof last === 'string') out[out.length - 1] = last + '<br>' + inline(line.replace(/^#+\s*/, ''));
      else out.push(inline(line.replace(/^#+\s*/, '')));
    });
    return out.filter(Boolean).map(function (b) {
      if (typeof b === 'string') return '<p>' + b + '</p>';
      return '<' + b.kind + '>' + b.items.map(function (i) { return '<li>' + inline(i) + '</li>'; }).join('') + '</' + b.kind + '>';
    }).join('');
  }
  function bubble(m) {
    var el = document.createElement('div');
    el.className = 'hb-m ' + (m.role === 'user' ? 'me' : 'bot');
    if (m.role === 'user') el.textContent = m.content;
    else {
      el.innerHTML = md(m.content || '') + (m.sources && m.sources.length && m.content ? '<div class="hb-src">' + m.sources.map(function (s) {
        return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title.replace(/\.md\b/, '')) + '</a>';
      }).join('') + '</div>' : '');
      if (m.note) el.insertAdjacentHTML('beforeend', '<p class="hb-note">' + m.note + '</p>');
    }
    return el;
  }
  function render() {
    log.innerHTML = '';
    log.appendChild(bubble({ role: 'assistant', content: HELLO }));
    msgs.forEach(function (m) { log.appendChild(bubble(m)); });
    if (busy && msgs.length && !msgs[msgs.length - 1].content) log.lastChild.innerHTML = '<span class="hb-typing"><i></i><i></i><i></i></span>';
    log.scrollTop = log.scrollHeight;
    mailLink();
  }
  function mailLink() {
    var t = msgs.filter(function (m) { return m.content; }).map(function (m) { return (m.role === 'user' ? 'Me: ' : 'Support Bot: ') + m.content; }).join('\n\n');
    var body = t ? 'Hi,\n\n\n\n---\nMy chat with the support Bot on taskdesk.dev:\n\n' + t.slice(-1500) : '';
    mail.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Taskdesk question') + (body ? '&body=' + encodeURIComponent(body) : '');
  }
  function fail(m, note) { m.content = ''; m.note = note; }
  var OFFLINE = 'I cannot answer right now. A person answers by email: <a href="mailto:' + MAIL + '">' + MAIL + '</a>, or open an issue on <a href="https://github.com/taskdeskdev/taskdesk/issues" target="_blank" rel="noopener">GitHub</a>.';

  function ask(q) {
    if (busy || !q.trim()) return;
    busy = true; send.disabled = true;
    msgs.push({ role: 'user', content: q.trim() });
    var m = { role: 'assistant', content: '' };
    msgs.push(m);
    render();
    var history = msgs.slice(0, -1).filter(function (x) { return x.content; }).slice(-12).map(function (x) { return { role: x.role, content: x.content }; });
    fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: history }) })
      .then(function (r) {
        if (r.status === 429) return r.json().then(function (j) {
          fail(m, j.limit === 'total' ? 'Lots of questions today, so I am taking a break. ' + OFFLINE : 'That is a lot of questions in a short time. Try again in a minute, or write to <a href="mailto:' + MAIL + '">' + MAIL + '</a>.');
        });
        if (!r.ok || !r.body) { fail(m, OFFLINE); return; }
        var reader = r.body.getReader(), dec = new TextDecoder(), buf = '';
        function pump() {
          return reader.read().then(function (x) {
            if (x.done) return;
            buf += dec.decode(x.value, { stream: true });
            var lines = buf.split('\n'); buf = lines.pop();
            lines.forEach(function (l) {
              if (!l) return;
              var o; try { o = JSON.parse(l); } catch (e) { return; }
              if (o.sources) m.sources = o.sources;
              if (o.t) m.content += o.t;
              if (o.error) { if (!m.content) fail(m, OFFLINE); else m.note = 'The answer stopped halfway. Ask again, or write to <a href="mailto:' + MAIL + '">' + MAIL + '</a>.'; }
            });
            render();
            return pump();
          });
        }
        return pump();
      })
      .catch(function () { if (!m.content) fail(m, OFFLINE); })
      .then(function () {
        if (!m.content && !m.note) fail(m, OFFLINE);
        // A failed answer is not sent along with the next question.
        busy = false; send.disabled = false; save(); render(); box.focus();
      });
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); var q = box.value; box.value = ''; grow(); ask(q); });
  box.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  function grow() { box.style.height = 'auto'; var h = box.scrollHeight; box.style.height = Math.min(h, 120) + 'px'; box.style.overflowY = h > 120 ? 'auto' : 'hidden'; }
  box.addEventListener('input', grow);
  wrap.querySelector('.hb-new').addEventListener('click', function () { if (busy) return; msgs = []; save(); render(); box.focus(); });

  function set(open) {
    card.hidden = !open; dot.setAttribute('aria-expanded', open); wrap.classList.toggle('open', open);
    try { sessionStorage.setItem('hb-seen', '1'); } catch (e) {}
    if (open) { render(); setTimeout(function () { box.focus(); }, 30); }
  }
  dot.addEventListener('click', function () { set(card.hidden); });
  wrap.querySelector('.hb-x').addEventListener('click', function () { set(false); dot.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !card.hidden) set(false); });
  // A one-time nudge per visit, after a while.
  var seen = false; try { seen = sessionStorage.getItem('hb-seen'); } catch (e) {}
  if (!seen) setTimeout(function () { if (card.hidden) wrap.classList.add('nudge'); setTimeout(function () { wrap.classList.remove('nudge'); }, 6000); }, 9000);
})();

// Downloads: one button for the visitor's own platform (Mac, Windows, Linux, iPhone or Android), the Stable/Beta
// choice for the desktop app, and one link with the other platforms' icons to the downloads page. [data-os-group]
// orders its [data-os] children (the desktop cards on the downloads page) with the visitor's system first.
// Two channels to start on: Stable (the default; the release `desktop`) and Beta (the pointer release `desktop-beta`,
// which carries the beta build's files under the same names). An app installed from the Beta files stays on beta by
// itself; Edge is a switch in the app (Settings › Care › Channel), not a download. The choice is kept per visitor
// (localStorage) and can come in the address (?channel=beta). [data-ch-cmd] shows the server install line for it.
(function () {
  var BASE = 'https://github.com/taskdeskdev/taskdesk/releases/download/';
  var CH = 'stable';
  try { CH = localStorage.getItem('td-channel') === 'beta' ? 'beta' : 'stable'; } catch (e) {}
  var q = /[?&]channel=(stable|beta)\b/.exec(location.search);
  if (q) CH = q[1];
  var ALL = 'download.html';
  // The Mac app is about to come in one build per chip (taskdeskdev/website#45): Apple silicon (M1 and newer) and
  // Intel. Set MAC_SPLIT once the release has Taskdesk-arm64.dmg and Taskdesk-x64.dmg. Browsers rarely say the chip
  // (Safari says Intel on every Mac), so Apple silicon is the default, every Mac since 2020; Chrome and Edge tell
  // (below) and an Intel Mac then gets its own build. The other build is on the downloads page.
  var MAC_SPLIT = true, MAC_ARM = true;
  var CHIP_KNOWN = !!(navigator.userAgentData && navigator.userAgentData.getHighEntropyValues);
  function links() {
    var R = BASE + (CH === 'beta' ? 'desktop-beta/' : 'desktop/');
    var dmg = !MAC_SPLIT ? 'Taskdesk.dmg' : MAC_ARM ? 'Taskdesk-arm64.dmg' : 'Taskdesk-x64.dmg';
    return {
      mac: { logo: 'apple', label: 'Download for Mac', href: R + dmg, desktop: true, sub: MAC_SPLIT ? (MAC_ARM ? 'Apple silicon' : 'Intel') : '' },
      windows: { logo: 'windows', label: 'Download for Windows', href: R + 'TaskdeskSetup.exe', desktop: true },
      // Linux: the AppImage (it updates itself on its channel); .deb, .rpm, apt and dnf are on the downloads page.
      linux: { logo: 'linux', label: 'Download for Linux', href: R + 'Taskdesk-x86_64.AppImage', desktop: true },
      iphone: { logo: 'apple', label: 'Get the iPhone beta', href: 'https://testflight.apple.com/join/5MjGPRa6' },
      // Android: no public download until Google Play is live (testers go on the Play internal track).
      android: { logo: 'android', label: 'Android app coming soon' }
    };
  }
  var ua = navigator.userAgent || '', pf = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  var mine = /Android/i.test(ua) ? 'android'
    : /iPhone|iPad|iPod/i.test(ua) || (/Mac/.test(pf) && navigator.maxTouchPoints > 1) ? 'iphone'
    : /Win/i.test(pf + ua) ? 'windows' : /Mac/i.test(pf + ua) ? 'mac' : /Linux|X11|CrOS/i.test(pf + ua) ? 'linux' : null;
  // The other platforms' icons on the "other platforms" link (Apple once, for Mac and iPhone).
  var ICONS = ['apple', 'windows', 'linux', 'android'];
  function icon(l) { return '<svg aria-hidden="true"><use href="logos.svg#' + l + '"/></svg>'; }
  function chooser() {
    return '<div class="dl-ch" role="group" aria-label="Release channel">' + ['stable', 'beta'].map(function (c) {
      return '<button type="button" data-ch="' + c + '" aria-pressed="' + (c === CH) + '"' + (c === 'beta' ? ' title="Each release a few days early. Switch any time in the app: Settings › Care › Channel."' : '') + '>' + (c === 'beta' ? 'Beta' : 'Stable') + '</button>';
    }).join('') + '</div>';
  }
  function render() {
    var OS = links();
    [].forEach.call(document.querySelectorAll('[data-ch-cmd]'), function (el) {
      el.textContent = el.getAttribute('data-ch-cmd').replace('| sudo bash', CH === 'beta' ? '| sudo env TASKDESK_UPDATE_CHANNEL=beta bash' : '| sudo bash');
    });
    var o = mine && OS[mine];
    var label = o ? o.label + (o.sub ? ' <small>' + o.sub + '</small>' : '') : '';
    // [data-dl-btn]: only the button (the home page's hero); without a download here it stays a link to the guide.
    [].forEach.call(document.querySelectorAll('[data-dl-btn]'), function (el) {
      if (!o || !o.href) return;
      el.href = o.href;
      el.innerHTML = icon(o.logo) + '<span>' + label + '</span>';
      el.classList.add('has-dl');
    });
    var main = !o ? '<a class="dl-btn" href="' + ALL + '"><span>Download Taskdesk</span></a>'
      : o.href ? '<a class="dl-btn" href="' + o.href + '">' + icon(o.logo) + '<span>' + label + '</span></a>'
      : '<span class="dl-btn soon" aria-disabled="true">' + icon(o.logo) + '<span>' + o.label + '</span></span>';
    var others = ICONS.filter(function (l) { return !o || l !== o.logo || (mine === 'mac' || mine === 'iphone'); });
    var other = '<a class="dl-other" href="' + ALL + '"><span class="dl-icons">' + others.map(icon).join('') + '</span>' + (o ? 'Other platforms' : 'All platforms') + '</a>';
    // A browser that cannot tell the chip (Safari, Firefox) gets the Intel build right under the Mac button.
    var intel = mine === 'mac' && MAC_SPLIT && !CHIP_KNOWN
      ? '<a class="dl-intel" href="' + BASE + (CH === 'beta' ? 'desktop-beta/' : 'desktop/') + 'Taskdesk-x64.dmg">Mac with an Intel chip? Download here</a>' : '';
    var html = '<div class="dl-line">' + main + (o && o.desktop ? chooser() : '') + '</div>' + intel + other;
    [].forEach.call(document.querySelectorAll('[data-dl]'), function (el) { el.innerHTML = html; });
  }
  render();
  // Chrome and Edge name the chip on request: an Intel Mac then gets the Intel build.
  var uad = navigator.userAgentData;
  if (MAC_SPLIT && mine === 'mac' && uad && uad.getHighEntropyValues) {
    uad.getHighEntropyValues(['architecture']).then(function (v) {
      if (v && v.architecture === 'x86') { MAC_ARM = false; render(); }
    }, function () {});
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ch]');
    if (!b) return;
    CH = b.getAttribute('data-ch');
    try { localStorage.setItem('td-channel', CH); } catch (e2) {}
    render();
    var again = document.querySelector('[data-ch="' + CH + '"]');
    if (again) again.focus();
  });
  var desk = mine === 'mac' || mine === 'windows' || mine === 'linux' ? mine : null;
  if (!desk) return;
  [].forEach.call(document.querySelectorAll('[data-os-group]'), function (g) {
    var items = [].slice.call(g.children).filter(function (i) { return i.hasAttribute('data-os'); });
    var me = items.filter(function (i) { return i.getAttribute('data-os') === desk; })[0];
    if (!me) return;
    g.insertBefore(me, g.firstChild); g.classList.add('has-mine');
    items.forEach(function (i) { i.classList.toggle('mine', i === me); i.classList.toggle('other', i !== me); });
  });
})();

// A link to a folded section (#ssh on the Get started page, old "Your server" links) opens it.
(function () {
  function open() {
    var el = location.hash && document.getElementById(location.hash.slice(1));
    var d = el && (el.tagName === 'DETAILS' ? el : el.closest && el.closest('details'));
    if (d) { d.open = true; el.scrollIntoView(); }
  }
  open(); window.addEventListener('hashchange', open);
})();

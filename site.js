// Scroll-linked animations play only while the person scrolls. A page that loads already scrolled down (a reload,
// back, a #link) starts in their finished state, until the first wheel, touch, key or click.
window.tdTouched = false;
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) {
  addEventListener(t, function () { window.tdTouched = true; }, { capture: true, passive: true });
});
window.tdAtRest = function () { return !window.tdTouched && scrollY > 0; };

// Shared by every page: the top bar (its line once the page scrolls, dark over dark sections), the GitHub stars,
// the Copy buttons and the reveal of [data-in] parts.
(function () {
  var top = document.getElementById('top');
  var darks = [].slice.call(document.querySelectorAll('.dk'));
  if (top) {
    // Once per frame, reads before writes: a scroll event fires several times a frame while a finger or a trackpad
    // flings (Safari most), and every read of a rectangle after a write forces the page to lay out again.
    var onRaf = 0;
    var on = function () {
      onRaf = 0;
      var dark = darks.some(function (d) { var r = d.getBoundingClientRect(); return r.top <= 30 && r.bottom > 30; }) || (top.hasAttribute('data-dark-top') && scrollY <= 40);
      var scrolled = scrollY > 4;
      if (scrolled !== top.classList.contains('scrolled')) top.classList.toggle('scrolled', scrolled);
      if (dark !== top.classList.contains('ondark')) top.classList.toggle('ondark', dark);
    };
    addEventListener('scroll', function () { if (!onRaf) onRaf = requestAnimationFrame(on); }, { passive: true }); on();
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
  // The Mac app comes in one build per chip: Apple silicon (M1 and newer) and Intel (Taskdesk-arm64.dmg,
  // Taskdesk-x64.dmg; Taskdesk.dmg is only the Apple silicon one, kept for old links). Browsers rarely say the chip
  // (Safari says Intel on every Mac), so Apple silicon is the default, every Mac since 2020; Chrome and Edge tell
  // (below) and an Intel Mac then gets its own build. The button does not name the chip: the other build is on the
  // downloads page, an Intel app on Apple silicon updates itself into the Apple silicon one, and the Apple silicon
  // disk image tells an Intel Mac where its build is.
  var MAC_SPLIT = true, MAC_ARM = true;
  // Safari and Firefox say "Intel" on every Mac: there the Mac button gets a small "Mac with Intel" link under it.
  var CHIP_KNOWN = !!(navigator.userAgentData && navigator.userAgentData.getHighEntropyValues);
  function links() {
    var R = BASE + (CH === 'beta' ? 'desktop-beta/' : 'desktop/');
    var dmg = !MAC_SPLIT ? 'Taskdesk.dmg' : MAC_ARM ? 'Taskdesk-arm64.dmg' : 'Taskdesk-x64.dmg';
    return {
      mac: { logo: 'apple', label: 'Download for Mac', short: 'Download', href: R + dmg, intel: MAC_SPLIT && MAC_ARM && !CHIP_KNOWN ? R + 'Taskdesk-x64.dmg' : '', desktop: true },
      windows: { logo: 'windows', label: 'Download for Windows', short: 'Download', href: R + 'TaskdeskSetup.exe', desktop: true },
      // Linux: the AppImage (it updates itself on its channel); .deb, .rpm, apt and dnf are on the downloads page.
      linux: { logo: 'linux', label: 'Download for Linux', short: 'Download', href: R + 'Taskdesk-x86_64.AppImage', desktop: true },
      // iPhone: the App Store on stable, the public TestFlight on beta.
      iphone: CH === 'beta' ? { logo: 'apple', label: 'Get the iPhone beta', short: 'Get the beta', href: 'https://testflight.apple.com/join/5MjGPRa6' }
        : { logo: 'apple', label: 'Download on the App Store', short: 'App Store', href: 'https://apps.apple.com/app/id6838464799' },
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
  // logos.svg sits next to site.js, so pages in a folder (docs/, compare/) find it too.
  var LOGOS = (document.currentScript && document.currentScript.src || 'site.js').replace(/site\.js(\?.*)?$/, 'logos.svg');
  function icon(l) { return '<svg aria-hidden="true"><use href="' + LOGOS + '#' + l + '"/></svg>'; }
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
    var label = o ? o.label : '';
    // [data-dl-btn] (the home page's hero) and the top bar's main button on every page: only the button, for this
    // platform; the bar's says just "Download" with the platform's icon. Without a download here (Android, unknown)
    // they stay links to the guide. The hero carries both texts: home.js shows the short one while it glides into
    // the bar's slot (.cta-fly.short).
    [].forEach.call(document.querySelectorAll('[data-dl-btn], header.top a.btn-primary'), function (el) {
      if (!o || !o.href) return;
      el.href = o.href;
      el.innerHTML = icon(o.logo) + (el.closest('header') ? '<span>' + o.short + '</span>'
        : '<span class="dl-long">' + label + '</span><span class="dl-short">' + o.short + '</span>');
      el.classList.add('has-dl');
      el.removeAttribute('aria-current');
    });
    var main = !o ? '<a class="dl-btn" href="' + ALL + '"><span>Download Taskdesk</span></a>'
      : o.href ? '<a class="dl-btn has-dl" href="' + o.href + '">' + icon(o.logo) + '<span class="dl-long">' + label + '</span><span class="dl-short">' + o.short + '</span></a>'
      : '<span class="dl-btn soon" aria-disabled="true">' + icon(o.logo) + '<span>' + o.label + '</span></span>';
    var others = ICONS.filter(function (l) { return !o || l !== o.logo || (mine === 'mac' || mine === 'iphone'); });
    var other = '<a class="dl-other" href="' + ALL + '"><span class="dl-icons">' + others.map(icon).join('') + '</span>' + (o ? 'Other platforms' : 'All platforms') + '</a>';
    var alt = o && o.intel ? '<a class="dl-alt" href="' + o.intel + '">Download for Mac with Intel</a>' : '';
    var html = '<div class="dl-line">' + main + (o && o.desktop ? chooser() : '') + '</div>' + alt + other;
    // The hero's small print gets the same link.
    [].forEach.call(document.querySelectorAll('[data-dl-alt]'), function (el) {
      el.innerHTML = o && o.intel ? ' · <a href="' + o.intel + '">Mac with Intel</a>' : '';
    });
    [].forEach.call(document.querySelectorAll('[data-dl]'), function (el) { el.innerHTML = html; });
    document.dispatchEvent(new Event('td:dl'));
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

// One download button on screen at a time.
// 1. The page's first download button ([data-glide]: the home page's hero, the Get started page's download box) glides
//    into the top bar's Download slot, never over the page's text: while it scrolls up to the bar it shrinks to the
//    bar button's size inside its own outline; once it sits in the bar's line it slides right into the slot as the page
//    scrolls on. GitHub makes room in step, the bar's items it passes fade out under it. Scroll-linked both ways.
// 2. Any other download button on the page (the home page's closing section): while it is on screen the bar's button
//    steps aside, and the page's button pulses once to catch the eye.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bar = document.getElementById('top');
  const slot = bar && bar.querySelector('.btn-primary'), gh = bar && bar.querySelector('.gh');
  if (!bar || !slot) return;
  const findHero = () => { const g = document.querySelector('[data-glide]'); if (!g) return null; const b = g.matches('a') ? g : g.querySelector('a.dl-btn'); return b && slot.classList.contains('has-dl') ? b : null; };
  let hero = findHero(), fly = null, home = null;
  const passed = [...bar.querySelectorAll('.logo, nav a'), gh].filter(Boolean);
  if (gh) gh.style.transition = 'background .15s';
  const SHRINK = 160; // px of scroll before the bar's line in which the button shrinks
  let S, T, O, cy, s1, dist, anchor, shift = 0, ghX = 0, p = 0, goal = 0, raf = 0; // ghX: GitHub's current slide to the right
  // What draw() needs of the bar, measured once (measure) instead of read in every frame: the bar sticks at the top, so
  // its words keep their places; the colors of its button only change with the bar's class (over dark sections).
  let barH = 0, passedBox = [], colorKey = '', colors = null;
  const lastStyle = new WeakMap(); // the last value written per element and property: unchanged ones are not written again
  const put = (el, props) => {
    let last = lastStyle.get(el); if (!last) lastStyle.set(el, last = {});
    for (const k in props) if (last[k] !== props[k]) { last[k] = props[k]; el.style[k] = props[k]; }
  };
  const box = (el, y) => { const r = el.getBoundingClientRect(), c = getComputedStyle(el); return { x: r.left, y: r.top + y, w: r.width, h: r.height, f: parseFloat(c.fontSize), pad: parseFloat(c.paddingLeft), r: parseFloat(c.borderTopLeftRadius), bg: c.backgroundColor, fg: c.color }; };
  const setup = () => {
    if (fly) fly.remove();
    fly = null;
    if (!hero) { bar.classList.remove('cta-seen'); return; }
    home = hero.closest('section') || document.body;
    if (getComputedStyle(home).position === 'static') home.style.position = 'relative';
    hero.classList.add('glide-src');
    fly = hero.cloneNode(true);
    fly.classList.add('cta-fly'); fly.classList.remove('glide-src', 'attn'); fly.setAttribute('aria-hidden', 'true'); fly.tabIndex = -1; fly.style.visibility = 'hidden';
    home.append(fly);
  };
  // GitHub sits in the Download button's place while that is away (on its way in, or stepped aside) and slides back
  // as it comes. On narrow phones it is already there (absolute) and fades out under the button instead.
  const measureShift = () => {
    shift = gh && getComputedStyle(gh).position === 'absolute' ? 0 : slot.offsetWidth + (parseFloat(getComputedStyle(slot.parentNode).columnGap) || 0);
    bar.style.setProperty('--gh-shift', shift + 'px');
  };
  const ghPos = () => {
    if (!gh) return;
    const away = bar.classList.contains('dl-near') && !bar.classList.contains('cta-seen') ? shift : 0;
    ghX = Math.max(hero && S ? shift * (1 - p) : 0, away);
    put(gh, { transform: `translateX(${ghX}px)` });
  };
  const measure = () => {
    measureShift();
    if (!hero) { ghPos(); return; }
    S = box(hero, scrollY); // in the page
    const b = bar.getBoundingClientRect(); T = box(slot, -b.top); // in the bar, once it is stuck at the top
    const o = home.getBoundingClientRect(); O = { x: o.left, y: o.top + scrollY };
    barH = bar.offsetHeight; colorKey = '';
    passedBox = passed.map(el => { const r = el.getBoundingClientRect(), dx = el === gh ? ghX : 0; return { el, left: r.left - dx, right: r.right - dx, top: r.top - b.top, bottom: r.bottom - b.top, width: r.width, height: r.height }; });
    cy = T.y + T.h / 2;
    s1 = S.y + S.h / 2 - cy; // the scroll at which the page's button reaches the bar's line
    anchor = S.w > T.w ? Math.min(1, Math.max(0, (T.x - S.x) / (S.w - T.w))) : 0; // shrink toward the side the slot is on
    dist = Math.min(280, Math.max(140, Math.abs(T.x - (S.x + (S.w - T.w) * anchor)) * .8));
    update();
  };
  const overlap = (a, r) => {
    const pad = 10;
    const ox = Math.min(a.x + a.w + pad, r.right) - Math.max(a.x - pad, r.left), oy = Math.min(a.y + a.h, r.bottom) - Math.max(a.y, r.top);
    return ox > 0 && oy > 0 && r.width ? Math.min(1, ox / r.width) * Math.min(1, oy / r.height) : 0;
  };
  const lerp = (u, v, t) => u + (v - u) * t;
  const draw = () => {
    if (!hero || !S) return;
    const y = scrollY, landed = p > .999;
    // Going home from the finished state a page loaded in, while the page's spot is below the bar's line: one straight
    // flight from the bar to the page's button, growing on the way.
    const back = free && p > goal && y < s1;
    const k = back ? p : Math.min(1, Math.max(0, (y - s1 + SHRINK) / SHRINK)), pinned = back || y >= s1;
    const w = lerp(S.w, T.w, k), h = lerp(S.h, T.h, k);
    const x = lerp(S.x + (S.w - w) * anchor, T.x, p);
    const flying = (k > 0 || p > .001) && !landed;
    // Before the bar's line the copy sits in the page (absolute: it scrolls with the page itself), after it in the bar (fixed).
    const top = back ? lerp(S.y + (S.h - h) / 2 - y, cy - h / 2, p) : pinned ? cy - h / 2 : S.y + (S.h - h) / 2 - y;
    if (flying) put(fly, {
      visibility: 'visible', position: pinned ? 'fixed' : 'absolute',
      width: w + 'px', height: h + 'px', fontSize: lerp(S.f, T.f, k) + 'px', paddingLeft: lerp(S.pad, T.pad, k) + 'px', paddingRight: lerp(S.pad, T.pad, k) + 'px', borderRadius: lerp(S.r, T.r, k) + 'px',
      // the bar's colors and its short label once the copy is about the bar button's size
      // (read live: the bar changes color over dark sections)
      ...(k > .5 ? barColors() : { background: S.bg, color: S.fg }),
      transform: pinned ? `translate(${x}px, ${top}px)` : `translate(${x - O.x}px, ${top + y - O.y}px)`
    });
    else put(fly, { visibility: 'hidden' });
    const short = w < S.w - 2; // the long label only while the copy still has its full width
    if (short !== fly.classList.contains('short')) fly.classList.toggle('short', short);
    put(hero, { visibility: flying || pinned || free ? 'hidden' : '' });
    if (landed === bar.classList.contains('cta-seen')) bar.classList.toggle('cta-seen', !landed);
    ghPos();
    // The button never covers the bar's words: what it passes fades out under it.
    const on = flying && top < barH ? { x, y: top, w, h } : null;
    for (const b of passedBox) { const o = on ? overlap(on, b.el === gh ? { ...b, left: b.left + ghX, right: b.right + ghX } : b) : 0; put(b.el, { opacity: o ? String(1 - Math.min(1, o * 2.5)) : '' }); }
  };
  // The bar button's colors (read live: the bar changes color over dark sections), looked up again only when the bar's class changes.
  const barColors = () => {
    if (colorKey !== bar.className || !colors) { colorKey = bar.className; const c = getComputedStyle(slot); colors = { background: c.backgroundColor, color: c.color }; }
    return colors;
  };
  // The slide never runs ahead of the page and never lags far behind it: on the way back it follows the scroll exactly
  // (so it is home, under the page's spot, before it leaves the bar's line and moves down again, the same path as on the way in),
  // on the way in it eases but stays within a short distance of where the scroll says it should be.
  const LAG = .25;
  let free = false; // easing back from the finished state a page loaded in: may be ahead of the scroll until it meets it
  const bound = () => { if (free && p > goal) return; free = false; p = Math.min(goal, Math.max(goal - LAG, p)); };
  const tick = () => {
    p += (goal - p) * (reduce ? 1 : .2);
    if (Math.abs(goal - p) < .0005) p = goal;
    bound(); draw(); raf = p === goal ? 0 : requestAnimationFrame(tick);
  };
  function update() {
    if (!hero || !S) return;
    if (tdAtRest()) { p = goal = 1; free = true; if (raf) { cancelAnimationFrame(raf); raf = 0; } draw(); return; }
    goal = Math.min(1, Math.max(0, (scrollY - s1) / dist)); bound();
    // One draw per frame, in the frame: the scroll event itself only says where to go. (It used to draw here and again
    // in every frame of the easing, twice per frame while the page was flung.)
    if (!raf) raf = requestAnimationFrame(tick);
  }
  // Where the page's button has landed in the bar (the home page's scroll arrow goes there).
  window.tdGlideEnd = () => (hero && S ? s1 + dist : 0);
  setup(); measure();
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', measure);
  document.fonts && document.fonts.ready.then(measure);

  // The other download buttons: the bar's steps aside while one is on screen, and it pulses once when it comes in.
  const seen = new Set(); let ghT = 0;
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
    es.forEach(e => {
      if (e.isIntersecting) {
        seen.add(e.target);
        if (!reduce) { e.target.classList.remove('attn'); void e.target.offsetWidth; e.target.classList.add('attn'); }
      } else seen.delete(e.target);
    });
    const near = seen.size > 0;
    if (near !== bar.classList.contains('dl-near')) {
      bar.classList.toggle('dl-near', near);
      if (gh) { gh.style.transition = 'background .15s, transform .3s cubic-bezier(.2, .7, .2, 1), opacity .25s, visibility .25s'; ghPos(); clearTimeout(ghT); ghT = setTimeout(() => { gh.style.transition = 'background .15s'; }, 350); }
    }
  }, { rootMargin: '-64px 0px 0px 0px', threshold: .6 }) : null;
  const watch = () => {
    if (!io) return;
    io.disconnect(); seen.clear(); bar.classList.remove('dl-near'); ghPos();
    document.querySelectorAll('main a.dl-btn:not(.cta-fly)').forEach(b => { if (b !== hero) io.observe(b); });
  };
  watch();
  // site.js draws the download boxes again when the channel changes: the buttons are new elements then.
  document.addEventListener('td:dl', () => { hero = findHero(); setup(); measure(); watch(); });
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

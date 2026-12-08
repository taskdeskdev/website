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

// Help bubble bottom right: a small support Bot. The chat is not connected yet; it points to email and GitHub.
(function () {
  var MAIL = 'support@taskdesk.dev'; // private-scan: allow the public support address
  var FACE = '<svg viewBox="14 14 152 152" aria-hidden="true"><circle cx="90" cy="94" r="58" fill="#a7f3d0"/><circle cx="90" cy="94" r="58" fill="none" class="sl" stroke-width="13" stroke-linecap="round" stroke-dasharray="252.48 111.95" transform="rotate(-112 90 94)"/><g class="eo"><circle cx="81" cy="90" r="7.5" class="fk"/><circle cx="115" cy="90" r="7.5" class="fk"/></g><g class="ec"><path d="M72.38 89q8.62 7.88 17.25 0" class="sk" fill="none" stroke-width="4.95" stroke-linecap="round"/><path d="M106.38 89q8.62 7.88 17.25 0" class="sk" fill="none" stroke-width="4.95" stroke-linecap="round"/></g><path d="M91.5 115q6.5 6.5 13 0" class="sk" fill="none" stroke-width="4" stroke-linecap="round"/><path d="M38 88A52 52 0 0 1 142 88" class="sl" fill="none" stroke-width="7" stroke-linecap="round" transform="translate(0 -14)"/><rect x="136" y="68" width="16" height="30" rx="8" class="fp sl" stroke-width="5"/><circle cx="36.61" cy="71.34" r="12.5" class="halo" fill="none" stroke="#4ade80" stroke-width="3"/><circle cx="36.61" cy="71.34" r="12.5" class="live"/><g class="zz"><path d="M150 46h11l-11 11h11 M165 31h8l-8 8h8" class="sl" fill="none" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></g><g class="act"><g transform="translate(116 114) scale(1.2)"><g class="ko"><path d="M7 15H57V27A5 5 0 0 0 57 37V49H7V37A5 5 0 0 0 7 27Z" class="fp sl" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 19V45" class="sk" fill="none" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 27H31M15 37H26" class="sk" fill="none" stroke-width="3.59" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M7 15H57V27A5 5 0 0 0 57 37V49H7V37A5 5 0 0 0 7 27Z" class="fp sl" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 19V45" class="sk" fill="none" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 27H31M15 37H26" class="sk" fill="none" stroke-width="3.59" stroke-linecap="round" stroke-linejoin="round"/></g></g></svg>';
  var wrap = document.createElement('div');
  wrap.className = 'helpbot';
  wrap.innerHTML =
    '<div class="hb-card" role="dialog" aria-label="Help" hidden>' +
      '<button type="button" class="hb-x" aria-label="Close">×</button>' +
      '<div class="hb-head"><span class="hb-face bot">' + FACE + '</span><div><b>Support Bot</b><span>Coming soon</span></div></div>' +
      '<p class="hb-msg">Hey, need any help? I am not switched on yet. Until then, a person answers:</p>' +
      '<a class="btn btn-primary btn-sm hb-btn" href="mailto:' + MAIL + '?subject=Taskdesk%20question">Write us an email</a>' +
      '<a class="hb-link" href="https://github.com/taskdeskdev/taskdesk/issues" target="_blank" rel="noopener">Or open an issue on GitHub</a>' +
    '</div>' +
    '<button type="button" class="hb-dot" aria-label="Need help?" aria-expanded="false"><span class="hb-face bot">' + FACE + '</span></button>';
  document.body.appendChild(wrap);
  var hero = document.getElementById('hero') || document.querySelector('.phero');
  if (hero && 'IntersectionObserver' in window && matchMedia('(max-width: 640px)').matches) {
    new IntersectionObserver(function (es) { wrap.classList.toggle('away', es[0].intersectionRatio > 0.25); }, { threshold: [0, 0.25, 0.5] }).observe(hero);
  }
  var card = wrap.querySelector('.hb-card'), dot = wrap.querySelector('.hb-dot');
  function set(open) { card.hidden = !open; dot.setAttribute('aria-expanded', open); wrap.classList.toggle('open', open); try { sessionStorage.setItem('hb-seen', '1'); } catch (e) {} }
  dot.addEventListener('click', function () { set(card.hidden); });
  wrap.querySelector('.hb-x').addEventListener('click', function () { set(false); dot.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !card.hidden) set(false); });
  // A one-time nudge per visit, after a while.
  var seen = false; try { seen = sessionStorage.getItem('hb-seen'); } catch (e) {}
  if (!seen) setTimeout(function () { if (card.hidden) wrap.classList.add('nudge'); setTimeout(function () { wrap.classList.remove('nudge'); }, 6000); }, 9000);
})();

// Downloads: the visitor's own computer system first and big, the other two smaller as "also for"; the phone apps
// always side by side, equal. [data-dl] gets the block (or "line": one sentence); [data-os-group] orders its
// [data-os] children (the desktop cards) the same way.
(function () {
  var R = 'https://github.com/taskdeskdev/taskdesk/releases/download/desktop/';
  var OS = {
    windows: { name: 'Windows', logo: 'windows', label: 'Download for Windows', href: R + 'TaskdeskSetup.exe' },
    mac: { name: 'Mac', logo: 'apple', label: 'Set up on a Mac', href: 'https://github.com/taskdeskdev/taskdesk/blob/master/SETUP.md' },
    linux: { name: 'Linux', logo: 'linux', label: 'Download for Linux', href: R + 'Taskdesk-x86_64.AppImage', more: [['.deb', R + 'taskdesk_amd64.deb'], ['.rpm', R + 'taskdesk-x86_64.rpm']] }
  };
  var PHONES = [
    { logo: 'apple', small: 'iPhone public beta on', big: 'TestFlight', href: 'https://testflight.apple.com/join/5MjGPRa6' },
    { logo: 'android', small: 'Android, download the', big: 'APK', href: 'https://github.com/taskdeskdev/taskdesk/releases/tag/android-preview' }
  ];
  var ORDER = ['windows', 'mac', 'linux'];
  var ua = navigator.userAgent || '', pf = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  var phone = /iPhone|iPad|iPod|Android/i.test(ua) || (/Mac/.test(pf) && navigator.maxTouchPoints > 1);
  var mine = phone ? null : /Win/i.test(pf + ua) ? 'windows' : /Mac/i.test(pf + ua) ? 'mac' : /Linux|X11|CrOS/i.test(pf + ua) ? 'linux' : null;
  var rest = ORDER.filter(function (k) { return k !== mine; });
  function icon(l) { return '<svg aria-hidden="true"><use href="logos.svg#' + l + '"/></svg>'; }
  function btn(k) {
    var o = OS[k];
    return '<a class="dl-btn" href="' + o.href + '">' + icon(o.logo) + '<span>' + o.label + '</span></a>';
  }
  [].forEach.call(document.querySelectorAll('[data-dl]'), function (el) {
    var html;
    if (el.getAttribute('data-dl') === 'line') {
      html = (mine ? '<a class="dl-main" href="' + OS[mine].href + '">' + icon(OS[mine].logo) + OS[mine].label + '</a> · Also for ' : 'Desktop app for ') +
        rest.map(function (k) { return '<a href="' + OS[k].href + '">' + OS[k].name + '</a>'; }).join(' and ') +
        ', and the phone apps for <a href="' + PHONES[0].href + '">iPhone</a> and <a href="' + PHONES[1].href + '">Android</a>.';
    } else {
      html = '<div class="dl-big">' + (mine ? btn(mine) + (OS[mine].more || []).map(function (m) { return '<a class="dl-more" href="' + m[1] + '">' + m[0] + '</a>'; }).join('') : ORDER.map(btn).join('')) + '</div>';
      if (mine) html += '<p class="dl-also">Also for ' + rest.map(function (k) { return '<a href="' + OS[k].href + '">' + icon(OS[k].logo) + OS[k].name + '</a>'; }).join(' ') + '</p>';
      var stores = '<div class="stores dl-phones">' + PHONES.map(function (p) {
        return '<a class="store" href="' + p.href + '">' + icon(p.logo) + '<span><small>' + p.small + '</small><b>' + p.big + '</b></span></a>';
      }).join('') + '</div>';
      // On a phone, the phone apps come first (still both, side by side).
      html = phone ? stores + '<p class="dl-also">Desktop app for ' + ORDER.map(function (k) { return '<a href="' + OS[k].href + '">' + icon(OS[k].logo) + OS[k].name + '</a>'; }).join(' ') + '</p>' : html + stores;
    }
    el.innerHTML = html;
  });
  if (!mine) return;
  [].forEach.call(document.querySelectorAll('[data-os-group]'), function (g) {
    var items = [].slice.call(g.children).filter(function (i) { return i.hasAttribute('data-os'); });
    var me = items.filter(function (i) { return i.getAttribute('data-os') === mine; })[0];
    if (!me) return;
    g.insertBefore(me, g.firstChild); g.classList.add('has-mine');
    items.forEach(function (i) { i.classList.toggle('mine', i === me); i.classList.toggle('other', i !== me); });
  });
})();

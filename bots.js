// The Bots page: the faces, the crew that wakes up one by one, the catalog filter and the trust levels.
(function () {
  var D = window.BOTDATA; if (!D) return;
  var face = function (id) { var f = D.dirs['a-ring'][id]; return f ? f.replace('<svg ', '<svg class="bot" ') : ''; };
  var byId = {}; D.bots.forEach(function (b) { byId[b.id] = b; });
  document.querySelectorAll('[data-face]').forEach(function (el) { el.innerHTML = face(el.dataset.face); });
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The crew: all asleep with their wake-up time; one after another wakes up, works (its count goes up) and sleeps again.
  // It moves for good, so a Pause button under it stops it (WCAG 2.2.2); with reduced motion it stands still and has none.
  var wall = document.getElementById('crewwall');
  if (wall) {
    var tiles = D.bots.map(function (b) {
      var t = document.createElement('div'); t.className = 'cw';
      t.innerHTML = '<span class="f" aria-hidden="true">' + face(b.id) + '</span><b></b><span class="job"></span><span class="st"></span>';
      t.querySelector('b').textContent = b.name; t.querySelector('.job').textContent = b.job;
      t.n = Math.max(0, b.count - 3); t.b = b; wall.append(t); return t;
    });
    var sleep = function (t) { t.classList.remove('awake'); t.querySelector('.bot').classList.add('off'); t.querySelector('.st').innerHTML = 'asleep &middot; wakes ' + t.b.wake; };
    var wake = function (t) { t.classList.add('awake'); t.querySelector('.bot').classList.remove('off'); };
    var show = function (t) { t.querySelector('.st').innerHTML = '<em>' + t.n + '</em> ' + t.b.what; };
    tiles.forEach(function (t, i) { if (reduce || i % 3 === 1) { wake(t); t.n = t.b.count; show(t); } else sleep(t); });
    if (!reduce) {
      var k = 0, timer = null, counting = [];
      var step = function () {
        var t = tiles[(k * 5) % tiles.length]; k++;
        if (t.classList.contains('awake')) { sleep(t); return; }
        wake(t); show(t);
        var ticks = 0, iv = setInterval(function () { if (t.n < t.b.count) { t.n++; show(t); } if (++ticks > 3) clearInterval(iv); }, 380);
        counting.push(iv);
      };
      var PAUSE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
      var PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>';
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'crew-pause'; btn.setAttribute('aria-controls', 'crewwall');
      var play = function (on) {
        clearInterval(timer); timer = null;
        counting.forEach(clearInterval); counting = [];
        if (on) timer = setInterval(step, 1100);
        btn.innerHTML = on ? PAUSE : PLAY; btn.setAttribute('aria-label', (on ? 'Pause' : 'Play') + ' the animation');
      };
      btn.addEventListener('click', function () { play(timer === null); });
      wall.after(btn); play(true);
    }
  }
  var ends = document.getElementById('endfaces');
  if (ends) ['bookkeeper', 'release', 'support', 'sales', 'social', 'inbox', 'assistant'].forEach(function (id) { var s = document.createElement('span'); s.innerHTML = face(id); ends.append(s); });

  // Catalog filter
  var btns = document.querySelectorAll('[data-f]');
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      document.querySelectorAll('#cat .hb').forEach(function (c) { c.hidden = b.dataset.f !== 'all' && c.dataset.g !== b.dataset.f; });
    });
  });

  // Trust levels of the Release engineer
  var L = [
    { name: 'Watch', alone: ['Read CI, Sentry and open pull requests', 'Write a short morning note'], ask: ['Every change, however small'] },
    { name: 'Propose', alone: ['Read CI, Sentry and open pull requests', 'Fix flaky tests in a worker task', 'Open pull requests with the fix'], ask: ['Merging', 'Every deploy'] },
    { name: 'Merge', alone: ['Read CI, Sentry and open pull requests', 'Fix flaky tests in a worker task', 'Open pull requests with the fix', 'Merge when every check is green'], ask: ['Every deploy', 'A database migration'] },
    { name: 'Deploy', alone: ['Read CI, Sentry and open pull requests', 'Fix flaky tests in a worker task', 'Open pull requests with the fix', 'Merge when every check is green', 'Deploy, and roll back a bad deploy'], ask: ['A database migration', 'Anything above its budget'] }
  ];
  var lvBtns = document.querySelectorAll('[data-lv]'), prev = [];
  var setLv = function (n) {
    var l = L[n];
    lvBtns.forEach(function (x) { x.setAttribute('aria-pressed', String(+x.dataset.lv === n)); });
    document.getElementById('lv-name').textContent = 'Level ' + n + ' · ' + l.name;
    document.querySelectorAll('.lv-meter i').forEach(function (m, i) { m.classList.toggle('on', i <= n); });
    var fill = function (id, items) { var ul = document.getElementById(id); ul.innerHTML = ''; items.forEach(function (x) { var li = document.createElement('li'); li.textContent = x; if (prev.indexOf(x) < 0) li.className = 'new'; ul.append(li); }); };
    fill('lv-alone', l.alone); fill('lv-ask', l.ask); prev = l.alone.concat(l.ask);
  };
  if (lvBtns.length) { lvBtns.forEach(function (b) { b.addEventListener('click', function () { setLv(+b.dataset.lv); }); }); prev = L[2].alone.concat(L[2].ask); setLv(2); }
})();

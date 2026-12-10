// Watch a new Taskdesk server set itself up (docs/deploy.md "Without SSH" in taskdeskdev/taskdesk), and make the setup
// token for it. The token is made here (crypto.getRandomValues, never sent anywhere) or read from the address's fragment
// (never sent to a server), kept in this tab only and taken out of the address. The page reads the server's sealed
// report from the setup relay every 3 s and opens it here with WebCrypto (setupclaim.js, the same file as the desktop
// app's electron/setupclaim.cjs, whose createTracker decides what to believe: the report number grows, the server's host
// and address are pinned from the first report, a join code only for that host, a 404 after a report ends it), checks
// from this device that the server's network ports are open (443/tcp: Headscale's /health; 3478/udp: a STUN answer
// through WebRTC), and shows the join code at the end. When the setup ended it stops and forgets the token.
(function () {
  'use strict';
  var S = window.TaskdeskSetup;
  var $ = function (id) { return document.getElementById(id); };
  if (!S || !S.createTracker || !window.crypto || !crypto.subtle) {
    $('su-ask').hidden = false;
    $('su-ask-err').hidden = false;
    $('su-ask-err').textContent = !S || !S.createTracker ? 'This page could not load its scripts. Reload it.' : 'This browser cannot open the server’s report (it needs WebCrypto over https).';
    $('su-make').disabled = true;
    return;
  }
  var KEY = 'taskdesk-setup-token';
  var POLL_MS = 3000;
  var FIREWALL_MS = 15000;

  // ?relay= only for a relay on this computer (tests); a server with its own relay is watched in the desktop app.
  var relay = S.RELAY;
  var q = new URLSearchParams(location.search).get('relay');
  if (q && S.relayOk(q) && /^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?\//.test(q)) relay = q;

  function takeToken() {
    var h = decodeURIComponent(location.hash.slice(1));
    if (h) {
      try {
        var t = S.parseToken(h).token;
        sessionStorage.setItem(KEY, t);
      } catch (e) {
        showAsk(e.message);
      }
      history.replaceState(null, '', location.pathname + location.search);
    }
    var saved = sessionStorage.getItem(KEY);
    if (!saved) return null;
    try {
      return S.parseToken(saved);
    } catch (e) {
      sessionStorage.removeItem(KEY);
      return null;
    }
  }

  function showAsk(err) {
    $('su-ask').hidden = false;
    $('su-watch').hidden = true;
    $('su-ask-err').hidden = !err;
    $('su-ask-err').textContent = err || '';
  }

  $('su-form').addEventListener('submit', function (e) {
    e.preventDefault();
    try {
      var t = S.parseToken($('su-token').value);
      sessionStorage.setItem(KEY, t.token);
      start(t, false);
    } catch (err) {
      showAsk(err.message);
    }
  });
  $('su-make').addEventListener('click', function () {
    S.makeToken().then(function (token) {
      sessionStorage.setItem(KEY, token);
      start(S.parseToken(token), true);
    });
  });
  $('su-forget').addEventListener('click', function () {
    sessionStorage.removeItem(KEY);
    location.reload();
  });

  // ---------- firewall checks ----------

  function checkTcp(host) {
    // Headscale's /health has no CORS headers: an opaque answer still proves that https on 443 works with a valid
    // certificate; a closed port or no certificate makes fetch fail.
    var ctl = new AbortController();
    var t = setTimeout(function () { ctl.abort(); }, 8000);
    return fetch('https://' + host + '/health', { mode: 'no-cors', cache: 'no-store', signal: ctl.signal })
      .then(function () { return 'ok'; }, function () { return 'fail'; })
      .finally(function () { clearTimeout(t); });
  }

  function checkUdp(host) {
    // A server-reflexive candidate from the server's own STUN (3478/udp, Headscale's relay) proves UDP reaches it.
    if (!window.RTCPeerConnection) return Promise.resolve(undefined);
    return new Promise(function (resolve) {
      var pc;
      var done = function (r) { try { pc.close(); } catch (e) {} clearTimeout(timer); resolve(r); };
      var timer = setTimeout(function () { done('fail'); }, 7000);
      try {
        pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:' + host + ':3478' }] });
        pc.onicecandidate = function (e) {
          if (e.candidate && / typ srflx /.test(e.candidate.candidate)) done('ok');
          if (!e.candidate) done('fail');
        };
        pc.createDataChannel('check');
        pc.createOffer().then(function (o) { return pc.setLocalDescription(o); }).catch(function () { done('fail'); });
      } catch (e) {
        done(undefined);
      }
    });
  }

  // ---------- the watch ----------

  var tab = 'cloud';
  var ENDED = { joined: 1, expired: 1, gone: 1, tampered: 1, noreport: 1 };
  function start(t, fresh) {
    $('su-ask').hidden = true;
    $('su-watch').hidden = false;
    var token = t.token;
    var keys = null;
    var tracker = S.createTracker();
    var checks = {};
    var lastFw = 0;
    var fwRunning = false;
    var error = '';
    var shownCode = '';

    function firewall() {
      var state = tracker.state;
      if (fwRunning || tracker.ended || !S.firewallDue(state) || Date.now() - lastFw < FIREWALL_MS) return;
      if (checks.tcp === 'ok' && checks.udp !== 'fail') return;
      // Only the host the first report named: a later report cannot point this browser somewhere else.
      var host = tracker.pin.meshHost;
      if (!host || String(state.server.meshHost || '').toLowerCase() !== host) return;
      fwRunning = true;
      lastFw = Date.now();
      if (!checks.tcp) checks = { tcp: 'checking', udp: 'checking' };
      render();
      Promise.all([checkTcp(host), checkUdp(host)]).then(function (r) {
        checks = { tcp: r[0], udp: r[1] };
        fwRunning = false;
        if (!tracker.ended) render();
      });
    }

    function render() {
      var v = tracker.view({ checks: checks, error: error });
      $('su-title').textContent = v.title;
      $('su-body').textContent = v.body || '';
      $('su-err').hidden = !v.error;
      $('su-err').textContent = v.error || '';
      var ol = $('su-steps');
      ol.textContent = '';
      ol.hidden = !v.steps.length;
      v.steps.forEach(function (s) {
        var li = document.createElement('li');
        li.className = s.status;
        li.appendChild(document.createElement('i'));
        var d = document.createElement('div');
        d.textContent = s.label;
        if (s.text && s.status !== 'pending') {
          var sm = document.createElement('small');
          sm.textContent = s.text;
          d.appendChild(sm);
        }
        li.appendChild(d);
        ol.appendChild(li);
      });
      var sv = v.server || {};
      $('su-srv').textContent = sv.ip || sv.meshHost ? 'Server ' + [sv.ip, sv.meshHost].filter(Boolean).join(' · ') + (sv.provider && sv.provider !== 'other' ? ' · ' + sv.providerName : '') : '';
      var c = v.checks || {};
      $('su-fw').hidden = !(c.due || c.tcp || c.udp) || !!ENDED[v.phase];
      ['tcp', 'udp'].forEach(function (k) {
        $('su-' + k).className = c[k] || '';
        $('su-' + k).title = c[k] === 'ok' ? 'reachable' : c[k] === 'fail' ? 'not reachable' : c[k] === 'checking' ? 'checking' : 'not checked in this browser';
      });
      $('su-fw').classList.toggle('bad', !!v.fix);
      $('su-fix').hidden = !v.fix;
      if (v.fix) {
        $('su-fixhead').textContent = 'Open ' + v.fix.ports + ' in the firewall in front of the server (' + v.fix.name + '):';
        $('su-fixtext').textContent = v.fix.text;
      }
      $('su-logbox').hidden = !v.log.length;
      $('su-log').textContent = v.log.join('\n');
      $('su-join').hidden = !v.join;
      if (v.join && v.join.code !== shownCode) {
        shownCode = v.join.code;
        $('su-code').textContent = v.join.code;
        $('su-open').href = v.join.code;
        $('su-open').textContent = 'Join ' + v.join.host + ' in the desktop app';
        $('su-host').textContent = v.join.host;
        $('su-qr').textContent = '';
        window.TaskdeskQR.toString(v.join.code, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }).then(function (svg) {
          if (shownCode === v.join.code) $('su-qr').innerHTML = svg; // the library's own SVG of our checked code
        });
      }
      if (v.join) $('su-until').textContent = 'Valid until ' + new Date(v.join.until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '.';
      $('su-ud').hidden = !!ENDED[v.phase];
      $('su-udtext').textContent = S.userData(token, tab);
      $('su-tcloud').setAttribute('aria-pressed', String(tab === 'cloud'));
      $('su-tbash').setAttribute('aria-pressed', String(tab === 'bash'));
      $('su-tcloud').classList.toggle('btn-ghost', tab !== 'cloud');
      $('su-tbash').classList.toggle('btn-ghost', tab !== 'bash');
      $('su-hint-cloud').hidden = tab !== 'cloud';
      $('su-hint-bash').hidden = tab !== 'bash';
      if (v.phase !== 'waiting' && !$('su-ud').dataset.touched) $('su-ud').open = false;
    }

    function poll() {
      (keys ? Promise.resolve(keys) : S.deriveKeys(t.key, t.id).then(function (k) { return (keys = k); }))
        .then(function () { return fetch(S.stateUrl(relay, t.id), { cache: 'no-store' }); })
        .then(function (r) {
          if (r.status === 404) { error = ''; tracker.gone(); return null; }
          if (!r.ok) { error = 'The setup relay answered ' + r.status + '. Trying again.'; return null; }
          return r.json().then(function (j) { return S.open(j.sealed, keys, t.id); }).then(function (s) { tracker.report(s); error = ''; });
        })
        .catch(function (e) {
          error = /open|belongs|damaged/.test(String(e && e.message)) ? e.message : 'The setup relay cannot be reached right now. Trying again.';
        })
        .then(function () {
          render();
          if (tracker.ended) {
            // The setup is over (joined, expired, deleted, or a report of another server): stop, and forget the token.
            sessionStorage.removeItem(KEY);
            $('su-forget').hidden = true;
            return;
          }
          firewall();
          setTimeout(poll, POLL_MS);
        });
    }

    $('su-ud').open = true;
    $('su-fresh').hidden = !fresh;
    $('su-ud').querySelector('summary').addEventListener('click', function () { $('su-ud').dataset.touched = '1'; });
    $('su-tcloud').onclick = function () { tab = 'cloud'; render(); };
    $('su-tbash').onclick = function () { tab = 'bash'; render(); };
    $('su-copy').onclick = function () { copy($('su-code').textContent, $('su-copy')); };
    $('su-app').href = S.setupLink(token);
    $('su-watchurl').textContent = S.watchUrl(token);
    render();
    poll();
  }

  function copy(text, btn) {
    var was = btn.textContent;
    navigator.clipboard.writeText(text).then(function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = was; }, 1600); },
      function () { btn.textContent = /Mac/.test(navigator.platform) ? 'Press ⌘C' : 'Press Ctrl+C'; });
  }
  document.querySelectorAll('[data-su-copy]').forEach(function (b) {
    b.addEventListener('click', function () { copy(document.querySelector(b.dataset.suCopy).textContent, b); });
  });

  var t = takeToken();
  if (t) start(t, false);
  else if (!$('su-ask-err').textContent) showAsk('');
})();

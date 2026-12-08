// deploy.html "Without SSH": makes a setup token in this browser (crypto.getRandomValues) and prints the user data with
// it inside, plus the watch links. Nothing is sent anywhere; setupclaim.js is the desktop app's electron/setupclaim.cjs.
(function () {
  'use strict';
  var S = window.TaskdeskSetup;
  var $ = function (id) { return document.getElementById(id); };
  if (!S || !$('gen-make')) return;
  if (!window.crypto || !crypto.getRandomValues) { $('gen-make').disabled = true; return; }
  var token = '';
  var tab = 'cloud';
  function show() {
    $('gen-ud').textContent = S.userData(token, tab);
    $('gen-tcloud').setAttribute('aria-pressed', String(tab === 'cloud'));
    $('gen-tbash').setAttribute('aria-pressed', String(tab === 'bash'));
    $('gen-tcloud').classList.toggle('btn-ghost', tab !== 'cloud');
    $('gen-tbash').classList.toggle('btn-ghost', tab !== 'bash');
  }
  $('gen-make').addEventListener('click', function () {
    token = S.makeToken();
    $('gen-watch').href = 'setup/#' + token;
    $('gen-app').href = S.setupLink(token);
    $('gen-out').hidden = false;
    $('gen-make').textContent = 'Make a new token';
    show();
  });
  $('gen-tcloud').addEventListener('click', function () { tab = 'cloud'; show(); });
  $('gen-tbash').addEventListener('click', function () { tab = 'bash'; show(); });
})();

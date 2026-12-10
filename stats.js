// stats.html: the numbers are already in the page (scripts/stats.py writes them on every build). When the browser
// kept an older copy of the page, stats.json (written by the same build) is newer: its plain numbers replace the old
// ones. If the fetch fails the page keeps what it has. Same formats as scripts/stats.py.
(function () {
  var box = document.querySelector('[data-as-of]');
  if (!box) return;
  var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function day(iso) { return M[+iso.slice(5, 7) - 1] + ' ' + (+iso.slice(8, 10)); }
  function num(n) { return Number(n).toLocaleString('en-US'); }
  function dur(h) {
    if (h == null) return 'n/a';
    if (h < 1) return Math.round(h * 60) + ' min';
    if (h < 48) return h.toFixed(1).replace(/\.0$/, '') + ' h';
    return (h / 24).toFixed(1) + ' days';
  }
  fetch('stats.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (s) {
    if (!s || !s.as_of || s.as_of <= (box.dataset.asOf || '')) return;
    var v = {
      prs_merged_7d: num(s.prs_merged_7d), prs_merged_30d: num(s.prs_merged_30d), prs_per_day_7d: String(s.prs_per_day_7d), prs_merged_total: num(s.prs_merged_total),
      median_hours_to_merge_30d: dur(s.median_hours_to_merge_30d), commits_30d: num(s.commits_30d),
      releases_30d: num(s.releases_30d), releases_split: s.releases_stable_30d + ' stable, ' + s.releases_beta_30d + ' beta',
      releases_by_workflow_share: (s.releases_30d ? Math.round(100 * s.releases_by_workflow_30d / s.releases_30d) : 0) + '%',
      releases_by_workflow_30d: s.releases_by_workflow_30d + ' of ' + s.releases_30d,
      desktop_builds_30d: num(s.desktop_builds_30d), contributors: num(s.contributors), stars: num(s.stars), forks: num(s.forks),
      good_first_issues_open: num(s.good_first_issues_open),
      public_since: day(s.public_since) + ', ' + s.public_since.slice(0, 4),
      as_of: day(s.as_of) + ', ' + s.as_of.slice(11, 16) + ' UTC'
    };
    document.querySelectorAll('[data-stat]').forEach(function (el) { if (v[el.dataset.stat] != null) el.textContent = v[el.dataset.stat]; });
    box.dataset.asOf = s.as_of;
  }).catch(function () {});
})();

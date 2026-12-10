# Builds the live numbers of stats.html ("Taskdesk builds Taskdesk") from the public GitHub API of the app repository
# (taskdeskdev/taskdesk): stats.json, plus the same numbers, the chart and the release table written into stats.html,
# so the page reads right without JavaScript and the committed copy is the fallback when GitHub does not answer.
#
# Only public data, only counts: no names, no handles, no titles. The time windows end at the start of the current
# hour (UTC), so the numbers change at most once an hour and the deploy's "anything changed" hash stays quiet in between.
#
# Run: python3 scripts/stats.py [--out DIR]. Writes DIR/stats.json and DIR/stats.html (default: this repository, which
# is committed). The deploy workflow runs it on every build. GH_TOKEN or GITHUB_TOKEN, when set, only raises the API
# rate limit (a run makes about 15 core requests and 3 search requests).
import datetime, html, json, os, pathlib, re, statistics, sys, urllib.parse, urllib.request

APP = os.environ.get('APP_REPO', 'taskdeskdev/taskdesk')
API = 'https://api.github.com'
root = pathlib.Path(__file__).resolve().parent.parent
UTC = datetime.timezone.utc
CHART_DAYS = 30
RELEASE_ROWS = 8
WORKFLOW = 'github-actions[bot]'  # who publishes a release the release workflow made


def get(path):
    token = os.environ.get('GH_TOKEN') or os.environ.get('GITHUB_TOKEN')
    req = urllib.request.Request(path if path.startswith('http') else API + path,
                                 headers={'Accept': 'application/vnd.github+json', 'User-Agent': 'taskdesk-site-stats'})
    if token:
        req.add_header('Authorization', f'Bearer {token}')
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def search_count(kind, q):
    return get(f'/search/{kind}?per_page=1&q=' + urllib.parse.quote(f'repo:{APP} {q}', safe=':>=+'))['total_count']


def ts(s):
    return datetime.datetime.fromisoformat(s.replace('Z', '+00:00'))


def iso(t):
    return t.strftime('%Y-%m-%dT%H:%M:%SZ')


def collect():
    now = datetime.datetime.now(UTC).replace(minute=0, second=0, microsecond=0)
    d7, d30 = now - datetime.timedelta(days=7), now - datetime.timedelta(days=30)
    repo = get(f'/repos/{APP}')
    created = ts(repo['created_at'])

    # Pull requests merged in the last 30 days: closed ones, newest first by creation (a stable order: a PR closed while
    # we page only pushes the others down, and keying by number drops the duplicate), until they were opened two weeks before
    # the window. Sorting by update would skip one now and then while a busy repository updates PRs between pages.
    merged, page = {}, 1
    while True:
        batch = get(f'/repos/{APP}/pulls?state=closed&sort=created&direction=desc&per_page=100&page={page}')
        for p in batch:
            if p.get('merged_at') and d30 <= ts(p['merged_at']) < now:
                merged[p['number']] = (ts(p['created_at']), ts(p['merged_at']))
        if len(batch) < 100 or ts(batch[-1]['created_at']) < d30 - datetime.timedelta(days=14):
            break
        page += 1
    merged = list(merged.values())
    m7 = sum(1 for _, m in merged if m >= d7)
    hours = [(m - c).total_seconds() / 3600 for c, m in merged]

    # Merged pull requests per day (UTC), the last CHART_DAYS days or since the repository went public.
    first = max(created.date(), (now - datetime.timedelta(days=CHART_DAYS - 1)).date())
    days = {}
    d = first
    while d <= now.date():
        days[d.isoformat()] = 0
        d += datetime.timedelta(days=1)
    for _, m in merged:
        if m.date().isoformat() in days:
            days[m.date().isoformat()] += 1
    # The day in progress ends at `now`; it is shown, marked as partial.

    releases, page = [], 1
    while True:
        batch = get(f'/repos/{APP}/releases?per_page=100&page={page}')
        releases += [r for r in batch if not r.get('draft') and r.get('published_at')]
        if len(batch) < 100:
            break
        page += 1
    versioned = sorted((r for r in releases if re.fullmatch(r'v\d+\.\d+\.\d+(-beta\.\d+)?', r['tag_name'])),
                       key=lambda r: r['published_at'], reverse=True)
    v30 = [r for r in versioned if d30 <= ts(r['published_at']) < now]
    desktop30 = [r for r in releases if re.fullmatch(r'desktop-v[\d.]+.*', r['tag_name']) and d30 <= ts(r['published_at']) < now]
    by_workflow = sum(1 for r in v30 if (r.get('author') or {}).get('login') == WORKFLOW)

    people = 0
    page = 1
    while True:
        batch = get(f'/repos/{APP}/contributors?per_page=100&page={page}')
        people += sum(1 for c in batch if c.get('type') == 'User')
        if len(batch) < 100:
            break
        page += 1

    return {
        'repo': APP,
        'as_of': now.isoformat().replace('+00:00', 'Z'),
        'public_since': created.date().isoformat(),
        'stars': repo['stargazers_count'],
        'forks': repo['forks_count'],
        'prs_merged_7d': m7,
        'prs_merged_30d': len(merged),
        # All time: the 30 days counted above plus what search finds before them (search lags a few minutes behind).
        'prs_merged_total': len(merged) + search_count('issues', f'is:pr is:merged merged:<{iso(d30)}'),
        'prs_per_day_7d': round(m7 / 7, 1),
        'median_hours_to_merge_30d': round(statistics.median(hours), 2) if hours else None,
        'commits_30d': search_count('commits', f'committer-date:{iso(d30)}..{iso(now - datetime.timedelta(seconds=1))}'),
        'releases_30d': len(v30),
        'releases_stable_30d': sum(1 for r in v30 if not r['prerelease']),
        'releases_beta_30d': sum(1 for r in v30 if r['prerelease']),
        'releases_by_workflow_30d': by_workflow,
        'desktop_builds_30d': len(desktop30),
        'contributors': people,
        'good_first_issues_open': search_count('issues', 'is:issue is:open label:"good first issue"'),
        'merged_per_day': [{'day': k, 'prs': v} for k, v in days.items()],
        'recent_releases': [{'tag': r['tag_name'], 'channel': 'beta' if r['prerelease'] else 'stable',
                             'published': r['published_at'],
                             'by': 'workflow' if (r.get('author') or {}).get('login') == WORKFLOW else 'hand'}
                            for r in versioned[:RELEASE_ROWS]],
    }


# ---- render (the same formats as stats.js) ---------------------------------------------------------------------------

def num(n):
    return f'{n:,}'


def dur(h):
    if h is None:
        return 'n/a'
    if h < 1:
        return f'{round(h * 60)} min'
    if h < 48:
        return f'{h:.1f} h'.replace('.0 h', ' h')
    return f'{h / 24:.1f} days'


def day_label(iso):
    d = datetime.date.fromisoformat(iso[:10])
    return f'{d.strftime("%b")} {d.day}'


def values(s):
    share = round(100 * s['releases_by_workflow_30d'] / s['releases_30d']) if s['releases_30d'] else 0
    return {
        'prs_merged_7d': num(s['prs_merged_7d']),
        'prs_merged_30d': num(s['prs_merged_30d']),
        'prs_per_day_7d': f"{s['prs_per_day_7d']:g}",
        'prs_merged_total': num(s['prs_merged_total']),
        'median_hours_to_merge_30d': dur(s['median_hours_to_merge_30d']),
        'commits_30d': num(s['commits_30d']),
        'releases_30d': num(s['releases_30d']),
        'releases_split': f'{s["releases_stable_30d"]} stable, {s["releases_beta_30d"]} beta',
        'releases_by_workflow_share': f'{share}%',
        'releases_by_workflow_30d': f'{s["releases_by_workflow_30d"]} of {s["releases_30d"]}',
        'desktop_builds_30d': num(s['desktop_builds_30d']),
        'contributors': num(s['contributors']),
        'stars': num(s['stars']),
        'forks': num(s['forks']),
        'good_first_issues_open': num(s['good_first_issues_open']),
        'public_since': day_label(s['public_since']) + ', ' + s['public_since'][:4],
        'as_of': day_label(s['as_of']) + ', ' + s['as_of'][11:16] + ' UTC',
    }


def chart(s):
    days = s['merged_per_day']
    top = max([d['prs'] for d in days] + [1])
    bars = []
    for i, d in enumerate(days):
        today = i == len(days) - 1
        label = f'{day_label(d["day"])}: {d["prs"]} pull requests merged' + (' (so far today)' if today else '')
        cls = ' class="part"' if today else ''
        bars.append(f'<li{cls} style="--h:{d["prs"] / top:.3f}" title="{html.escape(label)}">'
                    f'<span class="v">{d["prs"]}</span><span class="d">{html.escape(day_label(d["day"]))}</span></li>')
    return (f'<ol class="bars" style="--n:{len(days)}" aria-label="Pull requests merged per day, {html.escape(day_label(days[0]["day"]))} to '
            f'{html.escape(day_label(days[-1]["day"]))}">' + ''.join(bars) + '</ol>')


def table(s):
    rows = []
    for r in s['recent_releases']:
        tag = html.escape(r['tag'])
        rows.append(f'<tr><td><a href="https://github.com/{APP}/releases/tag/{tag}">{tag}</a></td>'
                    f'<td>{"Stable" if r["channel"] == "stable" else "Beta"}</td>'
                    f'<td>{html.escape(day_label(r["published"]))}, {r["published"][11:16]} UTC</td>'
                    f'<td>{"Release workflow" if r["by"] == "workflow" else "A maintainer"}</td></tr>')
    return ''.join(rows)


def fill(page, s):
    for k, v in values(s).items():
        page = re.sub(rf'(<[^>]*\bdata-stat="{k}"[^>]*>)[^<]*(<)', lambda m: m.group(1) + html.escape(v) + m.group(2), page)
    page = re.sub(r'(<!-- stats:chart -->).*?(<!-- /stats:chart -->)', lambda m: m.group(1) + chart(s) + m.group(2), page, flags=re.S)
    page = re.sub(r'(<!-- stats:releases -->).*?(<!-- /stats:releases -->)', lambda m: m.group(1) + table(s) + m.group(2), page, flags=re.S)
    page = re.sub(r'data-as-of="[^"]*"', f'data-as-of="{s["as_of"]}"', page)
    return page


def main():
    out = pathlib.Path(sys.argv[sys.argv.index('--out') + 1]) if '--out' in sys.argv else root
    s = collect()
    (out / 'stats.json').write_text(json.dumps(s, indent=1) + '\n')
    page = out / 'stats.html'
    page.write_text(fill(page.read_text(), s))
    print(f'stats: {s["prs_merged_7d"]} PRs merged in 7 days, {s["prs_merged_30d"]} in 30, {s["releases_30d"]} releases, as of {s["as_of"]}')


if __name__ == '__main__':
    main()

# Builds the changelog from the GitHub releases of the app repository (taskdeskdev/taskdesk): changelog/index.html
# (the site's look) and changelog/feed.xml (RSS 2.0). Newest first; versioned releases (v1.2.3, marked stable or beta) get their
# notes, the desktop builds (desktop-v1.2.3) are listed under the release of the same minor version. Rolling tags
# (desktop, android-preview) are left out.
#
# Release notes are Markdown, rendered here to safe HTML: every character is escaped first, raw HTML never passes
# through, links only to http(s) (relative ones point into the repository). A line that looks private (an email that
# is not public, an IP address, a tailnet or internal host name, a person's @handle, or an entry of the private
# denylist, the same hashed list as the CI private-data scan) is left out and reported, without its value.
#
# Long notes are curated for readers (curate below): items that only touch tests, CI or chores are left out, the same
# change listed twice shows once, at most HIGHLIGHTS items show up front and the rest is folded, grouped by area.
#
# Run: python3 scripts/changelog.py [--out DIR]. Writes DIR/changelog/ (default: this repository, which is committed).
# The deploy workflow runs it again on every build, so the live page follows new releases within 10 minutes.
# GH_TOKEN or GITHUB_TOKEN, when set, only raises the API rate limit; the releases are public.
import datetime, hashlib, html, json, os, pathlib, re, sys, urllib.request
from email.utils import format_datetime

SITE = 'https://taskdesk.dev'
APP = os.environ.get('APP_REPO', 'taskdeskdev/taskdesk')
REPO = f'https://github.com/{APP}'
FEED = f'{SITE}/changelog/feed.xml'
root = pathlib.Path(__file__).resolve().parent.parent
HIGHLIGHTS = 15  # notes with more list items than this show this many up front and fold the rest, grouped
try:
    from zoneinfo import ZoneInfo
    US = ZoneInfo('America/New_York')
except Exception:  # no tz database: UTC
    US = datetime.timezone.utc
report = []


# ---- fetch ---------------------------------------------------------------------------------------------------------

def fetch():
    token = os.environ.get('GH_TOKEN') or os.environ.get('GITHUB_TOKEN')
    out, page = [], 1
    while True:
        req = urllib.request.Request(f'https://api.github.com/repos/{APP}/releases?per_page=100&page={page}',
                                     headers={'Accept': 'application/vnd.github+json', 'User-Agent': 'taskdesk-site-changelog'})
        if token:
            req.add_header('Authorization', f'Bearer {token}')
        with urllib.request.urlopen(req, timeout=30) as r:
            batch = json.load(r)
        out += batch
        if len(batch) < 100:
            return [r for r in out if not r.get('draft')]
        page += 1


# ---- private data --------------------------------------------------------------------------------------------------

def load_allow():
    try:
        return set(a for a in json.loads((root / '.private-scan.json').read_text()).get('allow', []) if not a.startswith('/'))
    except Exception:
        return set()


def load_denylist():
    text = os.environ.get('PRIVATE_DENYLIST')
    if not text:
        f = os.environ.get('TASKDESK_PRIVATE_DENYLIST') or os.path.expanduser('~/.config/taskdesk/private-denylist.txt')
        try:
            text = pathlib.Path(f).read_text()
        except OSError:
            text = ''
    hashes, patterns = set(), []
    for line in text.splitlines():
        line = line.strip()
        if m := re.match(r'^sha256:([0-9a-f]{64})\b', line, re.I):
            hashes.add(m.group(1).lower())
        elif line.startswith('re:'):
            try:
                patterns.append(re.compile(line[3:], re.I))
            except re.error:
                pass
    return hashes, patterns


ALLOW = load_allow()
DENY, DENY_RE = load_denylist()
EMAIL = re.compile(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}')
IPV4 = re.compile(r'(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])')
SAFE_IP = re.compile(r'^(?:127\.|0\.0\.0\.0$|100\.64\.0\.\d+$|100\.100\.100\.100$)')
HOSTS = [
    ('tailnet host', re.compile(r'[a-z0-9-]+\.ts\.net\b', re.I)),
    ('tailnet name', re.compile(r'\btail[0-9a-f]{6,}\b', re.I)),
    ('internal host', re.compile(r'\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:internal|local|lan|corp|intranet|home\.arpa)\b', re.I)),
    ('internal host', re.compile(r'\b(?:intranet|staging|internal)\.[a-z0-9-]+\.[a-z]{2,}\b', re.I)),
    ('person handle', re.compile(r'(?<![\w.@/`])@[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\b(?![/.@])')),
    ('co-author line', re.compile(r'co-authored-by:', re.I)),
]


def candidates(tok):
    out = set()
    def add(s):
        s = s.strip('.:@_+-')
        if len(s) >= 3:
            out.add(s)
    t = tok.lower()
    add(t)
    for part in re.split(r'[@/]', t):
        add(part)
        dots = part.split('.')
        for i in range(1, len(dots) - 1):
            add('.'.join(dots[i:]))
        for seg in re.split(r'[.:+]', part):
            add(seg)
            bits = re.split(r'[-_]', seg)
            for i in range(len(bits)):
                for j in range(i + 1, min(len(bits), i + 3) + 1):
                    add('-'.join(bits[i:j]))
                    add('_'.join(bits[i:j]))
    return out


def private_hits(line):
    hits = []
    for m in EMAIL.finditer(line):
        if m.group(0).lower() not in ALLOW and not m.group(0).lower().endswith('@users.noreply.github.com'):
            hits.append('email address')
    for m in IPV4.finditer(line):
        if not SAFE_IP.match(m.group(0)) and m.group(0) not in ALLOW:
            hits.append('IP address')
    for label, rx in HOSTS:
        if rx.search(line):
            hits.append(label)
    if DENY:
        cands = set()
        for m in re.finditer(r'[A-Za-z0-9._@:+/-]+', line):
            cands |= candidates(m.group(0))
        words = re.findall(r'[A-Za-z0-9]+', line)
        cands |= {f'{a} {b}'.lower() for a, b in zip(words, words[1:])}
        if any(hashlib.sha256(c.encode()).hexdigest() in DENY for c in cands):
            hits.append('private denylist')
    if any(rx.search(line) for rx in DENY_RE):
        hits.append('private denylist pattern')
    return hits


def clean(tag, text):
    """The text without lines that look private; each dropped line is reported (tag, line, kind), never its value."""
    keep = []
    for n, line in enumerate((text or '').replace('\r\n', '\n').split('\n'), 1):
        hits = private_hits(line)
        if hits:
            report.append(f'{tag} line {n}: left out ({", ".join(sorted(set(hits)))})')
        else:
            keep.append(line)
    return '\n'.join(keep)


# ---- Markdown to safe HTML ------------------------------------------------------------------------------------------

def safe_url(url, tag):
    url = html.unescape(url).strip()
    if re.match(r'^https?://', url, re.I):
        return url
    if re.match(r'^[a-z][a-z0-9+.-]*:', url, re.I) or url.startswith('//'):
        return None  # javascript:, data:, mailto: and friends
    if url.startswith('#'):
        return None
    return f'{REPO}/blob/{tag}/{url.lstrip("./")}'


def inline(text, tag):
    slots = []
    def slot(h):
        slots.append(h)
        return f'\x00{len(slots) - 1}\x00'
    parts = re.split(r'(`[^`\n]+`)', text)
    out = []
    for p in parts:
        if len(p) > 1 and p.startswith('`') and p.endswith('`'):
            out.append(slot(f'<code>{html.escape(p[1:-1])}</code>'))
            continue
        s = html.escape(p)
        def link(m):
            u = safe_url(m.group(2), tag)
            label = m.group(1)
            return slot(f'<a href="{html.escape(u)}">{label}</a>') if u else label
        s = re.sub(r'\[([^\]\n]+)\]\(([^)\s]+)\)', link, s)
        s = re.sub(r'(?<![\w/])(https?://[^\s<>()\x00]+[^\s<>().,;:!?\x00])',
                   lambda m: slot(f'<a href="{m.group(1)}">{m.group(1)}</a>'), s)
        s = re.sub(r'(?<![\w&/#])#(\d+)\b', lambda m: slot(f'<a href="{REPO}/issues/{m.group(1)}">#{m.group(1)}</a>'), s)
        s = re.sub(r'\*\*(?=\S)(.+?)(?<=\S)\*\*', r'<strong>\1</strong>', s)
        out.append(s)
    s = ''.join(out)
    while '\x00' in s:
        s = re.sub(r'\x00(\d+)\x00', lambda m: slots[int(m.group(1))], s)
    return s


def markdown(md, tag):
    """A small, strict Markdown subset: paragraphs, headings, lists, fenced code, links, code, bold."""
    blocks, para, items, code = [], [], [], None
    def flush():
        nonlocal para, items
        if para:
            blocks.append(('p', inline(' '.join(para), tag)))
            para = []
        if items:
            blocks.append(('ul', items))
            items = []
    for line in md.split('\n'):
        if code is not None:
            if line.strip().startswith('```'):
                blocks.append(('pre', html.escape('\n'.join(code))))
                code = None
            else:
                code.append(line)
            continue
        if line.strip().startswith('```'):
            flush()
            code = []
        elif not line.strip():
            flush()
        elif m := re.match(r'^\s{0,3}(#{1,6})\s+(.*)$', line):
            flush()
            blocks.append(('h', inline(m.group(2).strip().rstrip('#').strip(), tag)))
        elif m := re.match(r'^\s*(?:[-*+]|\d+[.)])\s+(.*)$', line):
            if para:
                flush()
            items.append(m.group(1))
        elif items and re.match(r'^\s+\S', line):
            items[-1] += ' ' + line.strip()
        else:
            if items:
                flush()
            para.append(line.strip())
    if code is not None:
        blocks.append(('pre', html.escape('\n'.join(code))))
    flush()
    out, count = [], 0
    for kind, val in blocks:
        if kind == 'p':
            out.append(f'<p>{val}</p>')
        elif kind == 'h':
            out.append(f'<h4>{val}</h4>')
        elif kind == 'pre':
            out.append(f'<pre><code>{val}</code></pre>')
        else:
            count += len(val)
            out.append('<ul>\n' + '\n'.join(f'<li>{inline(i, tag)}</li>' for i in val) + '\n</ul>')
    return '\n'.join(out), count


# ---- curation ------------------------------------------------------------------------------------------------------

# Picked by hand for releases with long notes (PR numbers, in this order); other long releases take their first
# feature items.
PICKS = {
    'v0.3.1-beta.1': [272, 281, 436, 297, 383, 428, 347, 375, 417, 328, 321, 278, 381, 458, 518],
}
# Rewritten on the way out (stale facts in old notes): pattern, replacement.
REWRITE = [
    (re.compile(r"The repository is `?[\w.-]+/taskdesk`?; contributions need no sign-off"), "Contributions need no sign-off"),
]
INTERNAL_PREFIX = re.compile(r'\b(?:tests?|ci|lint|docs|chore|refactor|website|play feature graphic)\b', re.I)
INTERNAL_TEXT = re.compile(r'^(?:tests?\b|website\b|remove the unused\b|remove the proton|update-mac\.sh\b)|: test that\b', re.I)
FIXISH = re.compile(r'^(?:fix(?:es)?\b|restore\b)|\bfix(?:es)?\b|\bno longer\b|\bnever crash|\bcrash|\bflaky\b|\bstale\b', re.I)
GROUPS = [
    ('Phone apps', r'iphone|android|phone|\bios\b|duo|autofill'),
    ('Desktop app and computers', r'desktop|\bmac\b|windows|linux|cua|computer use|chrome|private window|private badge'),
    ('Inbox and messengers', r'inbox|email|slack|discord|telegram|whatsapp|messenger|reply to one|reply quote|^reply$'),
    ('Passwords and logins', r'password|vault|passkey|login|sms_code|approval'),
    ('Bots, tasks and to-dos', r'\bbots?\b|hire a bot|\btasks?\b|to-dos?\b|\bissues\b|step list|priority|archive|\bsessions?\b|runner|queued|send now|merge cards|undo'),
    ('Server, network and updates', r'server|network|update|care|release channel|placement|heavy|restart|service|kit|nightly|memory|usage|connector|account|provider|antigravity|codex|claude|pairing|store'),
]


def tidy(text):
    """Small fixes for public copy: no em or en dashes, US percent signs."""
    text = re.sub(r'(\d)\s*[–—]\s*(\d)', r'\1 to \2', text)
    text = re.sub(r'\s+[–—]\s+', ', ', text)
    text = text.replace('–', '-').replace('—', ', ')
    return re.sub(r'(\d) %', r'\1%', text)


def split_items(md):
    """Top-level list items (with their continuation lines) and the other lines of a note."""
    items, rest, code = [], [], False
    for line in md.split('\n'):
        if line.strip().startswith('```'):
            code = not code
            rest.append(line)
        elif not code and (m := re.match(r'^(?:[-*+]|\d+[.)])\s+(.*)$', line)):
            items.append(m.group(1))
        elif not code and items and re.match(r'^\s+\S', line) and (not rest or rest[-1] != ''):
            items[-1] += ' ' + line.strip()
        else:
            rest.append(line)
    return items, '\n'.join(rest).strip()


def prefix(item):
    return item.split(':', 1)[0] if ':' in item[:60] else ''


def internal(item):
    return bool(INTERNAL_PREFIX.search(prefix(item)) or INTERNAL_TEXT.search(item))


def words(item):
    body = re.sub(r'\(#\d+\)', '', item.split(':', 1)[1] if prefix(item) else item)
    return set(re.findall(r'[a-z0-9]+', body.lower()))


def refs(item):
    return re.findall(r'#(\d+)', item)


def curate(items):
    """Drop internal items and the same change listed twice; returns (kept, left out)."""
    kept, dropped = [], 0
    own = {}
    for it in items:
        if m := re.search(r'\(#(\d+)\)\s*$', it):
            own[m.group(1)] = it
    for it in items:
        if internal(it):
            dropped += 1
            continue
        w = words(it)
        twin = any(len(w) >= 5 and len(w & words(k)) / len(w | words(k)) >= 0.6 for k in kept)
        r = refs(it)
        follow = len(r) > 1 and r[0] in own and own[r[0]] is not it and own[r[0]] in kept
        if twin or follow:
            dropped += 1
            continue
        kept.append(it)
    return kept, dropped


def group_of(item):
    if FIXISH.search(item):
        return 'Fixes'
    for hay in (prefix(item), item):
        for name, rx in GROUPS:
            if hay and re.search(rx, hay, re.I):
                return name
    return 'Look and feel'


def notes_html(tag, md):
    """(page HTML, feed HTML, number of items shown in all)."""
    for rx, new in REWRITE:
        md = rx.sub(new, md)
    items, rest = split_items(tidy(md))
    kept, dropped = curate(items)
    rest_html, _ = markdown(rest, tag) if rest else ('', 0)
    if len(kept) <= HIGHLIGHTS:
        lst = ('<ul>\n' + '\n'.join(f'<li>{inline(i, tag)}</li>' for i in kept) + '\n</ul>') if kept else ''
        out = '\n'.join(x for x in (lst, rest_html) if x)
        return out, out, len(kept)
    by_pr = {m.group(1): it for it in kept if (m := re.search(r'\(#(\d+)\)\s*$', it))}
    top = [by_pr[str(n)] for n in PICKS.get(tag, []) if str(n) in by_pr]
    if not top:
        top = [i for i in kept if group_of(i) != 'Fixes'][:HIGHLIGHTS]
    top = top[:HIGHLIGHTS]
    hl = '<h4>Highlights</h4>\n<ul>\n' + '\n'.join(f'<li>{inline(i, tag)}</li>' for i in top) + '\n</ul>'
    order = [g for g, _ in GROUPS] + ['Look and feel', 'Fixes']
    groups = {g: [] for g in order}
    for it in kept:
        groups[group_of(it)].append(it)
    body = '\n'.join(f'<h4>{g} ({len(groups[g])})</h4>\n<ul>\n' + '\n'.join(f'<li>{inline(i, tag)}</li>' for i in groups[g]) + '\n</ul>'
                     for g in order if groups[g])
    note = f'\n<p class="cl-builds">Tests, CI changes and duplicates are left out ({dropped}).</p>' if dropped else ''
    more = f'<details class="cl-more"><summary>All {len(kept)} changes, by area</summary>\n{body}{note}\n</details>'
    page_html = '\n'.join(x for x in (hl, rest_html, more) if x)
    feed_html = '\n'.join(x for x in (hl, rest_html, f'<p><a href="{SITE}/changelog/#{html.escape(tag)}">All {len(kept)} changes</a></p>') if x)
    return page_html, feed_html, len(kept)


# ---- model ---------------------------------------------------------------------------------------------------------

VER = re.compile(r'^v(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$')
DESK = re.compile(r'^desktop-v(\d+)\.(\d+)\.(\d+)$')


def when(r):
    return datetime.datetime.fromisoformat((r.get('published_at') or r['created_at']).replace('Z', '+00:00'))


def us_date(d):
    d = d.astimezone(US)
    return f'{d:%B} {d.day}, {d.year}'


def build(rels):
    versions, builds = [], {}
    for r in rels:
        tag = r['tag_name']
        if m := VER.match(tag):
            versions.append(r)
        elif m := DESK.match(tag):
            builds.setdefault((int(m.group(1)), int(m.group(2))), []).append(r)
    versions.sort(key=when, reverse=True)
    entries = []
    for r in versions:
        tag = r['tag_name']
        m = VER.match(tag)
        notes, feed_notes, n = notes_html(tag, clean(tag, r.get('body')))
        entries.append(dict(tag=tag, version=tag[1:], beta=bool(r.get('prerelease') or m.group(4)), date=when(r),
                            url=r['html_url'], notes=notes, feed_notes=feed_notes, items=n,
                            minor=(int(m.group(1)), int(m.group(2)))))
    # Desktop builds go under the newest stable release of their minor version (else their own line).
    stable = {}
    for e in entries:
        if not e['beta']:
            stable.setdefault(e['minor'], e)
    for minor, bs in builds.items():
        bs.sort(key=lambda r: tuple(int(x) for x in DESK.match(r['tag_name']).groups()), reverse=True)
        e = stable.get(minor)
        if e:
            e['builds'] = bs
    return entries


# ---- output --------------------------------------------------------------------------------------------------------

def relink(fragment):
    """The site's header and footer, with their links made relative to /changelog/."""
    def fix(m):
        v = m.group(2)
        if re.match(r'^(?:[a-z]+:|//|#)', v):
            return m.group(0)
        if v.startswith('changelog/'):
            v = v[len('changelog/'):] or './'
        elif v.startswith('./'):
            v = '../' + v[2:]
        else:
            v = '../' + v
        return f'{m.group(1)}="{v}"'
    return re.sub(r'\b(href|src)="([^"]*)"', fix, fragment)


def entry_html(e):
    badge = ' <span class="cl-beta">Beta</span>' if e['beta'] else ' <span class="cl-beta cl-stable">Stable</span>'
    notes = e['notes'] or '<p>No release notes.</p>'
    builds = ''
    if e.get('builds'):
        links = ', '.join(f'<a href="{html.escape(b["html_url"])}">{html.escape(b["tag_name"][len("desktop-v"):])}</a>'
                          for b in e['builds'])
        builds = f'<p class="cl-builds">Desktop builds (Windows, Linux): {links}</p>'
    return f'''    <section class="cl-entry" id="{html.escape(e["tag"])}">
    <h2><a href="#{html.escape(e["tag"])}">{html.escape(e["version"])}</a>{badge}</h2>
    <p class="cl-date"><time datetime="{e["date"]:%Y-%m-%d}">{us_date(e["date"])}</time> · <a href="{html.escape(e["url"])}">Release on GitHub</a></p>
{notes}
{builds}
    </section>'''


def page(entries):
    tpl = (root / 'security.html').read_text()
    header = relink(tpl[tpl.index('<header'):tpl.index('</header>') + len('</header>')].replace(' aria-current="page"', ''))
    footer = relink(tpl[tpl.index('<footer'):])
    title = 'Changelog'
    desc = 'What changed in each Taskdesk release, newest first: server, web, desktop and phone apps.'
    url = f'{SITE}/changelog/'
    body = '\n'.join(entry_html(e) for e in entries) or '    <p>No releases yet.</p>'
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title} | Taskdesk</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<link rel="alternate" type="application/rss+xml" title="Taskdesk releases" href="{FEED}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Taskdesk">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/icon.png">
<meta name="theme-color" content="#fafaf8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#141210" media="(prefers-color-scheme: dark)">
<link rel="icon" href="../icon.png" type="image/png">
<link rel="preload" href="../fonts/geist.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../site.css">
<link rel="stylesheet" href="../pages.css">
<link rel="stylesheet" href="../docs/docs.css">
<link rel="stylesheet" href="changelog.css">
</head>
<body>
{header}
<main class="dpage">
  <div class="wrap doc-wrap">
    <h1>Changelog</h1>
    <p class="lede">What changed in each Taskdesk release, newest first. Taken from the <a href="{REPO}/releases">releases on GitHub</a>. Follow along with the <a href="feed.xml">RSS feed</a>.</p>
    <article class="doc-body cl">
{body}
    </article>
  </div>
</main>
{footer}'''


def feed(entries):
    def rfc(d):
        return format_datetime(d.astimezone(datetime.timezone.utc), usegmt=True)
    items = []
    for e in entries:
        t = f'Taskdesk {e["version"]}' + (' (beta)' if e['beta'] else ' (stable)')
        items.append(f'''  <item>
    <title>{html.escape(t)}</title>
    <link>{SITE}/changelog/#{html.escape(e["tag"])}</link>
    <guid isPermaLink="false">{html.escape(APP)}@{html.escape(e["tag"])}</guid>
    <pubDate>{rfc(e["date"])}</pubDate>
    <description>{html.escape(e["feed_notes"] or "No release notes.")}</description>
  </item>''')
    last = rfc(entries[0]['date']) if entries else rfc(datetime.datetime(2026, 12, 1, tzinfo=datetime.timezone.utc))
    return f'''<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Taskdesk releases</title>
  <link>{SITE}/changelog/</link>
  <atom:link href="{FEED}" rel="self" type="application/rss+xml"/>
  <description>What changed in each Taskdesk release, newest first.</description>
  <language>en-us</language>
  <lastBuildDate>{last}</lastBuildDate>
{chr(10).join(items)}
</channel>
</rss>
'''


def main():
    out = root
    if '--out' in sys.argv:
        out = pathlib.Path(sys.argv[sys.argv.index('--out') + 1])
    entries = build(fetch())
    d = out / 'changelog'
    d.mkdir(parents=True, exist_ok=True)
    (d / 'index.html').write_text(page(entries))
    (d / 'feed.xml').write_text(feed(entries))
    if out != root and (root / 'changelog' / 'changelog.css').exists() and not (d / 'changelog.css').exists():
        (d / 'changelog.css').write_bytes((root / 'changelog' / 'changelog.css').read_bytes())
    gha = os.environ.get('GITHUB_ACTIONS') == 'true'
    for line in report:
        print(f'::warning title=changelog::{line}' if gha else f'left out: {line}', file=sys.stderr)
    print(f'{len(entries)} releases, {len(report)} lines left out')


if __name__ == '__main__':
    main()

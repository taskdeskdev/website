# Builds the public docs on taskdesk.dev from the app repository's Markdown, step by step: only the pages listed in
# docs-published.txt go out. Writes docs/<slug>.html (the site's look) and docs/<slug>.md (plain text for LLMs),
# docs/index.html, sitemap.xml and llms.txt. The output is committed, so the deploy stays without a build step.
#
#   python3 scripts/docs.py --app ~/Source/taskdesk      (a checkout of taskdeskdev/taskdesk, its master branch)
#
# Needs Python 3 with the markdown package (pip install markdown).
import argparse, datetime, html, pathlib, re, subprocess, sys

import markdown

SITE = 'https://taskdesk.dev'
REPO = 'https://github.com/taskdeskdev/taskdesk'
root = pathlib.Path(__file__).resolve().parent.parent

# The site's own pages, for sitemap.xml and llms.txt: path, title, one line.
PAGES = [
    ('', 'Taskdesk', 'Runs Claude Code, Codex and other agents on your own server, with your tools, logins and connectors. Web, desktop and phone apps.'),
    ('bots.html', 'Bots', 'Standing agents with a job that does not end: a schedule, a level, a budget and a team.'),
    ('bots/templates/', 'Bot templates', 'Ready-made Bots to copy: each one a bot.md with its schedule, its level and what it reports.'),
    ('bots/templates/security-updates.html', 'Security & Updates Bot template', 'A Bot that keeps dependencies current and opens a fix PR for every security alert: its bot.md, schedule, gate and install steps.'),
    ('bots/templates/production-bug-fixer.html', 'Production Bug Fixer Bot template', 'A Bot that watches your error tracker, finds the commit behind each new error and opens a fix PR with a test: its bot.md, schedule, gate and install steps.'),
    ('mobile.html', 'Apps', 'Taskdesk apps for iPhone, Android, Windows, Linux and Mac.'),
    ('get-started.html', 'Get started', 'Download the app, then run agents on your own server, set up from the app. About 15 minutes.'),
    ('security.html', 'Security', 'What Taskdesk protects, how, and the one thing it does not.'),
    ('privacy.html', 'Privacy', 'What the app and this website collect: no telemetry in the app.'),
    ('changelog/', 'Changelog', 'What changed in each Taskdesk release, newest first. RSS: https://taskdesk.dev/changelog/feed.xml'),
    ('stats.html', 'Taskdesk builds Taskdesk', 'Live numbers from the public repository: pull requests merged, releases, contributors, good first issues.'),
    ('careers.html', 'Careers', 'Open roles at Taskdesk: fully remote, worldwide.'),
    ('careers-student-software-engineer.html', 'Student Software Engineer (part-time)', 'Part-time role next to your studies, remote.'),
    ('careers-software-engineer.html', 'Software Engineer', 'Full-time role, remote, worldwide.'),
    ('careers-open-source-developer-advocate.html', 'Open Source Developer Advocate', 'Part-time role, remote, worldwide.'),
]

# Docs that are for maintainers and advanced setups, not for a new user: the hub lists them in their own group.
# The hub's order: first steps first. Pages not named here follow in the order of docs-published.txt.
ORDER = ['overview', 'self-host', 'mesh', 'iphone', 'android', 'security-model', 'passwords', 'logins', 'inbox',
         'messengers', 'whatsapp', 'voice-transcription', 'memory', 'todos', 'care', 'chrome', 'support', 'contributing',
         'connectors', 'connector-gateway', 'accounts', 'coordinator', 'leftovers']
ADVANCED = {'contributing', 'connectors', 'connector-gateway', 'accounts', 'coordinator', 'leftovers'}

# The comparison pages (scripts/compare.py keeps their list).
sys.dont_write_bytecode = True
sys.path.insert(0, str(root / 'scripts'))
import compare  # noqa: E402
COMPARE = compare.site_pages()


def read_list():
    """docs-published.txt: `slug | source path in the app repo | title | description`, # for comments."""
    entries = []
    for line in (root / 'docs-published.txt').read_text().splitlines():
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        slug, src, title, desc = [p.strip() for p in line.split('|', 3)]
        entries.append(dict(slug=slug, src=src, title=title, desc=desc))
    return entries


def fix_links(md, src, published):
    """Links between docs: to the published page when it is on the site, else to the file on GitHub."""
    by_src = {e['src']: e['slug'] for e in published}
    base = pathlib.PurePosixPath(src).parent

    def repl(m):
        text, target = m.group(1), m.group(2)
        if re.match(r'^(https?:|mailto:|#)', target):
            return m.group(0)
        path, _, frag = target.partition('#')
        norm = str(pathlib.PurePosixPath(*_resolve(base / path)))
        if norm in by_src:
            url = by_src[norm] + '.html'
        else:
            url = f'{REPO}/blob/master/{norm}'
        return f'[{text}]({url}{"#" + frag if frag else ""})'

    return re.sub(r'\[([^\]]*)\]\(([^)\s]+)\)', repl, md)


def _resolve(p):
    out = []
    for part in pathlib.PurePosixPath(p).parts:
        if part == '..':
            if out:
                out.pop()
        elif part != '.':
            out.append(part)
    return out


def page(title, desc, path, body, current=''):
    url = f'{SITE}/{path}'
    t = html.escape(title)
    d = html.escape(desc, quote=True)
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t} | Taskdesk docs</title>
<meta name="description" content="{d}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Taskdesk">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/icon.png">
<meta name="theme-color" content="#fafaf8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#141210" media="(prefers-color-scheme: dark)">
<link rel="icon" href="../icon.png" type="image/png">
<link rel="preload" href="../fonts/geist.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../site.css">
<link rel="stylesheet" href="../pages.css">
<link rel="stylesheet" href="docs.css">
</head>
<body>
<header class="top" id="top">
  <div class="wrap">
    <a class="logo" href="../" aria-label="Taskdesk home"><img src="../icon.png" alt=""><span>Taskdesk</span></a>
    <nav aria-label="Main">
      <a href="../bots.html">Bots</a>
      <a href="../mobile.html">Apps</a>
      <a href="../security.html">Security</a>
      <a href="../get-started.html">Get started</a>
    </nav>
    <div class="spacer"></div>
    <a class="btn btn-sm btn-ghost gh" href="{REPO}" aria-label="Taskdesk on GitHub"><svg class="lg" aria-hidden="true"><use href="../logos.svg#github"/></svg><span>GitHub</span><span class="stars" data-stars hidden></span></a>
    <a class="btn btn-sm btn-primary" href="../get-started.html">Install</a>
  </div>
</header>
<main class="dpage">
  <div class="wrap doc-wrap">
{body}
  </div>
</main>
<footer class="foot dk">
  <div class="wrap">
    <div class="f-row">
      <nav class="f-links" aria-label="Footer"><a href="../bots.html">Bots</a><a href="../mobile.html">Apps</a><a href="../compare/">Compare</a><a href="../docs/">Docs</a><a href="../changelog/">Changelog</a><a href="../stats.html">Live stats</a><a href="https://github.com/taskdeskdev/taskdesk">Source code</a><a href="https://github.com/taskdeskdev/taskdesk/issues">Report a bug</a><a href="../security.html">Security</a><a href="../privacy.html">Privacy</a><a href="../legal.html">Legal notice</a><a href="../careers.html">Careers</a></nav>
      <div class="f-right"><nav class="f-social" aria-label="Taskdesk on other platforms"><a href="https://x.com/taskdeskapp" aria-label="Taskdesk on X" title="X"><svg aria-hidden="true"><use href="../logos.svg#x"/></svg></a><a href="https://bsky.app/profile/taskdesk.dev" aria-label="Taskdesk on Bluesky" title="Bluesky"><svg aria-hidden="true"><use href="../logos.svg#bluesky"/></svg></a><a href="https://www.linkedin.com/company/taskdeskapp" aria-label="Taskdesk on LinkedIn" title="LinkedIn"><svg aria-hidden="true"><use href="../logos.svg#linkedin"/></svg></a><a href="https://www.youtube.com/@taskdeskapp" aria-label="Taskdesk on YouTube" title="YouTube"><svg aria-hidden="true"><use href="../logos.svg#youtube"/></svg></a><a href="https://www.instagram.com/taskdeskapp" aria-label="Taskdesk on Instagram" title="Instagram"><svg aria-hidden="true"><use href="../logos.svg#instagram"/></svg></a><a href="https://www.threads.com/@taskdeskapp" aria-label="Taskdesk on Threads" title="Threads"><svg aria-hidden="true"><use href="../logos.svg#threads"/></svg></a><a href="https://www.tiktok.com/@taskdeskapp" aria-label="Taskdesk on TikTok" title="TikTok"><svg aria-hidden="true"><use href="../logos.svg#tiktok"/></svg></a></nav><a class="btn btn-sm btn-ghost gh" href="https://github.com/taskdeskdev/taskdesk"><svg class="lg" aria-hidden="true"><use href="../logos.svg#github"/></svg><span>Star on GitHub</span><span class="stars" data-stars hidden></span></a></div>
    </div>
    <div class="f-fine"><span>Open source, MIT. Agents act with your real accounts.</span><span>Logos are trademarks of their owners.</span></div>
  </div>
  <div class="wm" aria-hidden="true"><span>Taskdesk</span></div>
</footer>
<script src="../site.js"></script>
</body>
</html>
'''


def git_date(app, src):
    out = subprocess.run(['git', '-C', str(app), 'log', '-1', '--format=%cs', '--', src], capture_output=True, text=True).stdout.strip()
    return out or datetime.date.today().isoformat()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--app', required=True, help='checkout of taskdeskdev/taskdesk')
    app = pathlib.Path(ap.parse_args().app).expanduser()
    entries = read_list()
    out = root / 'docs'
    out.mkdir(exist_ok=True)
    keep = {'index.html', 'docs.css'}
    for e in entries:
        md = (app / e['src']).read_text()
        md = fix_links(md, e['src'], entries)
        e['date'] = git_date(app, e['src'])
        body = markdown.markdown(md, extensions=['tables', 'fenced_code', 'toc', 'sane_lists'])
        src_link = f'{REPO}/blob/master/{e["src"]}'
        body = (f'    <p class="doc-crumb"><a href="./">Docs</a> / {html.escape(e["title"])}</p>\n'
                f'    <article class="doc-body">\n{body}\n    </article>\n'
                f'    <p class="doc-meta">Updated {e["date"]}. Source: <a href="{src_link}">{e["src"]}</a> on GitHub. '
                f'Plain text: <a href="{e["slug"]}.md">{e["slug"]}.md</a>.</p>')
        (out / f'{e["slug"]}.html').write_text(page(e['title'], e['desc'], f'docs/{e["slug"]}.html', body))
        (out / f'{e["slug"]}.md').write_text(md)
        keep |= {f'{e["slug"]}.html', f'{e["slug"]}.md'}
    for f in out.iterdir():
        if f.name not in keep:
            f.unlink()
            print('removed', f.name)

    def items(group):
        return '\n'.join(
            f'      <li><a href="{e["slug"]}.html"><b>{html.escape(e["title"])}</b><span>{html.escape(e["desc"])}</span></a></li>'
            for e in sorted(entries, key=lambda e: ORDER.index(e['slug']) if e['slug'] in ORDER else len(ORDER))
            if (e['slug'] in ADVANCED) == group)
    hub = (f'    <h1>Taskdesk docs</h1>\n'
           f'    <p class="lede">How to install, run and use Taskdesk. We\'re adding pages. Until then, the rest is in '
           f'<a href="{REPO}/tree/master/docs">the docs folder on GitHub</a>. For agents: <a href="../llms.txt">llms.txt</a>.</p>\n'
           f'    <h2>Guides</h2>\n'
           f'    <ul class="doc-list">\n{items(False)}\n    </ul>\n'
           f'    <h2>For maintainers and advanced setups</h2>\n'
           f'    <p>Contributing, connector internals and the tools we use to build Taskdesk with Claude Code.</p>\n'
           f'    <ul class="doc-list">\n{items(True)}\n    </ul>')
    (out / 'index.html').write_text(page('Docs', 'Taskdesk documentation: install on your own server, Bots, memory, messengers, security and more.', 'docs/', hub, 'docs'))

    today = datetime.date.today().isoformat()
    urls = [(f'{SITE}/{p}', today) for p, _, _ in PAGES] + [(f'{SITE}/docs/', today)]
    urls += [(f'{SITE}/{p}', compare.CHECKED) for p, _, _ in COMPARE]
    urls += [(f'{SITE}/docs/{e["slug"]}.html', e['date']) for e in entries]
    sm = ''.join(f'  <url><loc>{u}</loc><lastmod>{d}</lastmod></url>\n' for u, d in urls)
    (root / 'sitemap.xml').write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{sm}</urlset>\n')

    llms = ['# Taskdesk', '',
            '> Taskdesk runs Claude Code, Codex and other agents on your own server, with your own tools, logins and '
            'connectors. They work until a task is done and bring you only what needs you. Any engine (Claude Code, OpenAI '
            'Codex, Google Antigravity, OpenRouter, local models), with web, desktop, iPhone and Android apps. Open source, '
            'MIT license.', '',
            f'Source code: {REPO}', '', '## Pages', '']
    llms += [f'- [{t}]({SITE}/{p}): {d}' for p, t, d in PAGES]
    llms += ['', '## Compare', '']
    llms += [f'- [{t}]({SITE}/{p}): {d}' for p, t, d in COMPARE]
    llms += ['', '## Docs', '']
    llms += [f'- [{e["title"]}]({SITE}/docs/{e["slug"]}.md): {e["desc"]}' for e in entries]
    llms += ['', '## Optional', '', f'- [All docs on GitHub]({REPO}/tree/master/docs): the full docs folder, including developer notes',
             f'- [Releases]({REPO}/releases): desktop app downloads and release notes', '']
    (root / 'llms.txt').write_text('\n'.join(llms))
    print(f'{len(entries)} docs pages, {len(urls)} sitemap URLs')


if __name__ == '__main__':
    sys.exit(main())

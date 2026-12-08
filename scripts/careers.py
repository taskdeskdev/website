# Builds the careers pages: careers.html (all roles), careers-<slug>.html (one per role, with schema.org JobPosting
# for Google for Jobs) and jobs.xml (a feed for job search sites). The roles live in ROLES below; the output is
# committed, like docs/. Run: python3 scripts/careers.py
import datetime, html, json, pathlib

SITE = 'https://taskdesk.dev'
REPO = 'https://github.com/taskdeskdev/taskdesk'
APPLY = 'jobs@taskdesk.dev'
COMPANY = 'Sauerbier & Gutberlet GmbH'
POSTED = '2026-12-09'
VALID = '2027-03-31'
root = pathlib.Path(__file__).resolve().parent.parent

CONTRACT = ('Employment everywhere. In Germany you are employed directly by Sauerbier & Gutberlet GmbH, the company '
            'behind Taskdesk. In every other country you get a local employment contract through an employer of record, '
            'with the same pay, paid holidays and local benefits. Fully remote, flexible hours, no fixed core times.')

PR_NOTE = ('Optional, but it says more than a CV: send a pull request to <a href="' + REPO + '">Taskdesk on GitHub</a> '
           'in addition to your CV. Pick an open issue or fix something that bothers you. It also moves the open-source '
           'project forward, which is good either way.')

ROLES = [
    dict(slug='working-student', title='Working Student, Software Engineering', type='PART_TIME',
         hours='15 to 20 hours a week, more in semester breaks', pay='EUR 20 to 25 per hour',
         pay_min=20, pay_max=25, unit='HOUR',
         short='Work on a real open-source product next to your studies: server, web app, desktop and phone apps.',
         about='You build features and fix bugs across Taskdesk while you study. You pick up issues from the tracker, '
               'ship them as pull requests, and see them in the hands of users within days.',
         do=['Build features in the TypeScript server and the web app',
             'Fix bugs reported by users and write the test that catches them',
             'Help with the desktop app (Electron) and, if you like, the iPhone (Swift) or Android (Kotlin) apps',
             'Improve the docs when you notice something is unclear'],
         need=['Enrolled at a university (any country), computer science or a related field',
               'Solid TypeScript or JavaScript; you have built something people use',
               'Proficiency in AI coding: you build with Claude Code, Codex or similar tools every day',
               'Good written English'],
         nice=['Experience with Node.js, React or Electron', 'Open-source contributions', 'Swift or Kotlin']),
    dict(slug='software-engineer', title='Software Engineer', type='FULL_TIME',
         hours='Full-time', pay='EUR 65,000 to 85,000 a year, depending on experience',
         pay_min=65000, pay_max=85000, unit='YEAR',
         short='Own large parts of Taskdesk end to end: server, apps, integrations and the way agents run.',
         about='You own whole areas of Taskdesk: from the server that runs the agents to the apps people use to '
               'answer them. Small team, short paths, and your work is public on GitHub.',
         do=['Design and build features across the server, web app, desktop and phone apps',
             'Make agent runs reliable: sessions, schedules, connectors, logins and approvals',
             'Keep self-hosting simple: installs, updates, backups on any Linux server',
             'Review pull requests from the community and help contributors get them merged'],
         need=['3+ years building and shipping production software',
               'Strong TypeScript and Node.js; comfortable on Linux servers',
               'Proficiency in AI coding: you build with Claude Code, Codex or similar tools every day',
               'You care about security, because agents act with real accounts',
               'Good written English'],
         nice=['Electron, Swift or Kotlin', 'Systems work: systemd, networking, Tailscale or WireGuard',
               'Maintainer experience in open source']),
    dict(slug='open-source-developer-advocate', title='Open Source Developer Advocate (part-time)', type='PART_TIME',
         hours='About 20 hours a week', pay='EUR 30 to 40 per hour',
         pay_min=30, pay_max=40, unit='HOUR',
         short='Be the first person developers and self-hosters meet: docs, examples, GitHub and community.',
         about='You make Taskdesk easy to start with and pleasant to contribute to. You write, you build small examples, '
               'and you are around where developers ask questions.',
         do=['Answer issues and discussions on GitHub and help contributors land their first pull request',
             'Write and improve docs, install guides and examples',
             'Turn real setups into short tutorials and recipes',
             'Bring what users ask for back to the team, with clear issues'],
         need=['You have written docs, tutorials or talks that developers liked',
               'You can read and write TypeScript and run a Linux server',
               'Proficiency in AI coding: you build with Claude Code, Codex or similar tools every day',
               'Very good written English'],
         nice=['Open-source maintainer or community experience', 'Video or live demos', 'Self-hosting as a hobby']),
]

with open(root / 'security.html') as f:
    tpl = f.read()
HEAD_END = tpl.index('</head>')
HEADER = tpl[tpl.index('<header'):tpl.index('</header>') + len('</header>')].replace(' aria-current="page"', '')
FOOTER = tpl[tpl.index('<footer'):]


def page(path, title, desc, body, jsonld=None):
    url = f'{SITE}/{path}'
    t, d = html.escape(title), html.escape(desc, quote=True)
    ld = f'<script type="application/ld+json">\n{json.dumps(jsonld, indent=1)}\n</script>\n' if jsonld else ''
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t} | Taskdesk</title>
<meta name="description" content="{d}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Taskdesk">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/icon.png">
<meta name="theme-color" content="#fafaf8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#141210" media="(prefers-color-scheme: dark)">
<link rel="icon" href="icon.png" type="image/png">
<link rel="preload" href="fonts/geist.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="site.css">
<link rel="stylesheet" href="pages.css">
<link rel="stylesheet" href="docs/docs.css">
{ld}</head>
<body>
{HEADER}
<main class="dpage">
  <div class="wrap doc-wrap">
{body}
  </div>
</main>
{FOOTER}'''


def ul(items):
    return '<ul>' + ''.join(f'<li>{i}</li>' for i in items) + '</ul>'


def jobposting(r):
    return {
        '@context': 'https://schema.org/', '@type': 'JobPosting',
        'title': r['title'], 'description': f'<p>{r["about"]}</p>{ul(r["do"])}{ul(r["need"])}',
        'datePosted': POSTED, 'validThrough': VALID + 'T23:59', 'employmentType': r['type'],
        'hiringOrganization': {'@type': 'Organization', 'name': 'Taskdesk', 'legalName': COMPANY,
                               'sameAs': REPO, 'url': SITE, 'logo': f'{SITE}/icon.png'},
        'jobLocationType': 'TELECOMMUTE',
        'applicantLocationRequirements': {'@type': 'Country', 'name': 'Worldwide'},
        'baseSalary': {'@type': 'MonetaryAmount', 'currency': 'EUR',
                       'value': {'@type': 'QuantitativeValue', 'minValue': r['pay_min'], 'maxValue': r['pay_max'],
                                 'unitText': r['unit']}},
        'directApply': True,
    }


def role_body(r):
    mail = f'mailto:{APPLY}?subject={html.escape(r["title"])}'
    return f'''    <p class="doc-crumb"><a href="careers.html">Careers</a> / {html.escape(r["title"])}</p>
    <article class="doc-body">
    <h1>{html.escape(r["title"])}</h1>
    <p class="lede">{r["short"]}</p>
    <table><tbody>
    <tr><th>Where</th><td>Fully remote, worldwide. English is the team language.</td></tr>
    <tr><th>Hours</th><td>{r["hours"]}</td></tr>
    <tr><th>Pay</th><td>{r["pay"]}</td></tr>
    <tr><th>Contract</th><td>{CONTRACT}</td></tr>
    </tbody></table>
    <h2>About the role</h2>
    <p>{r["about"]}</p>
    <h2>What you do</h2>
    {ul(r["do"])}
    <h2>What you bring</h2>
    {ul(r["need"])}
    <h2>Nice to have</h2>
    {ul(r["nice"])}
    <h2>How to apply</h2>
    <p>Email your CV and a few lines about something you built to <a href="{mail}">{APPLY}</a>.</p>
    <p>{PR_NOTE}</p>
    </article>'''


def about_taskdesk():
    return ('<p>Taskdesk runs background agents with your own tools, logins and connectors. They work until a task is '
            'done and bring you only what needs you, on the web, the desktop and the phone. It is open source (MIT) and '
            f'self-hosted: <a href="{REPO}">github.com/taskdeskdev/taskdesk</a>.</p>')


def main():
    for r in ROLES:
        (root / f'careers-{r["slug"]}.html').write_text(page(
            f'careers-{r["slug"]}.html', r['title'], f'{r["short"]} Fully remote, worldwide. {r["pay"]}.',
            role_body(r), jobposting(r)))
    items = '\n'.join(
        f'      <li><a href="careers-{r["slug"]}.html"><b>{html.escape(r["title"])}</b>'
        f'<span>{r["hours"]} · {r["pay"]} · remote, worldwide</span></a></li>' for r in ROLES)
    hub = f'''    <h1>Work on Taskdesk</h1>
    <div class="lede">{about_taskdesk()}</div>
    <p style="margin-top:20px">We are a small team. Everyone works fully remote, from any country, with flexible hours and no fixed core times. {CONTRACT.split(". ", 1)[1].rsplit(" Fully remote", 1)[0]}</p>
    <ul class="doc-list">
{items}
    </ul>
    <h2>How we hire</h2>
    <p>Email your CV to <a href="mailto:{APPLY}">{APPLY}</a>. {PR_NOTE}</p>'''
    (root / 'careers.html').write_text(page('careers.html', 'Careers',
        'Open roles at Taskdesk: working student, software engineer, open source developer advocate. Fully remote, worldwide.', hub))

    # jobs.xml: the common XML feed format job search sites read (Indeed-style).
    now = datetime.datetime.now(datetime.timezone.utc).strftime('%a, %d %b %Y %H:%M:%S GMT')
    jobs = []
    for r in ROLES:
        desc = f'{r["about"]} What you do: ' + '; '.join(r['do']) + '. What you bring: ' + '; '.join(r['need']) + '.'
        jobs.append(f'''  <job>
    <title><![CDATA[{r["title"]}]]></title>
    <date><![CDATA[{POSTED}]]></date>
    <referencenumber><![CDATA[taskdesk-{r["slug"]}]]></referencenumber>
    <url><![CDATA[{SITE}/careers-{r["slug"]}.html]]></url>
    <company><![CDATA[Taskdesk]]></company>
    <city><![CDATA[Remote]]></city>
    <country><![CDATA[Worldwide]]></country>
    <remotetype><![CDATA[Fully remote]]></remotetype>
    <email><![CDATA[{APPLY}]]></email>
    <description><![CDATA[{desc}]]></description>
    <salary><![CDATA[{r["pay"]}]]></salary>
    <jobtype><![CDATA[{"fulltime" if r["type"] == "FULL_TIME" else "parttime"}]]></jobtype>
  </job>''')
    (root / 'jobs.xml').write_text(f'<?xml version="1.0" encoding="utf-8"?>\n<source>\n  <publisher>Taskdesk</publisher>\n'
                                   f'  <publisherurl>{SITE}/careers.html</publisherurl>\n  <lastBuildDate>{now}</lastBuildDate>\n'
                                   + '\n'.join(jobs) + '\n</source>\n')
    print(f'{len(ROLES)} roles')


if __name__ == '__main__':
    main()

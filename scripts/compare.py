# Builds the comparison pages: compare/index.html and compare/taskdesk-vs-<slug>.html, one per product in PRODUCTS.
# Every claim about another product carries a source link and the date it was checked (AS_OF); the Taskdesk column
# comes from the app's README. scripts/docs.py lists these pages in sitemap.xml and llms.txt (site_pages() below).
# The output is committed, like docs/ and the careers pages. Run: python3 scripts/compare.py
import html, json, pathlib, re

SITE = 'https://taskdesk.dev'
REPO = 'https://github.com/taskdeskdev/taskdesk'
README = f'{REPO}#readme'
AS_OF = 'December 2026'
CHECKED = '2026-12-08'
root = pathlib.Path(__file__).resolve().parent.parent

# The rows every table has, in order: key, label.
ROWS = [
    ('what', 'What it is'),
    ('runs', 'Where the agent runs'),
    ('models', 'Models'),
    ('price', 'Price'),
    ('selfhost', 'Self-hosting'),
    ('source', 'Open source'),
    ('reach', 'Where you follow along'),
    ('beyond', 'Beyond code'),
]

# The Taskdesk column, the same on every page. Source: the README of taskdeskdev/taskdesk.
TASKDESK = {
    'what': 'Background agents with your own tools, logins and connectors. An orchestrator answers routine stops and '
            'brings you only real decisions, as cards with buttons.',
    'runs': 'Your own Linux server (recommended) or your Mac. Agents keep working while your computer sleeps when they '
            'run on a server.',
    'models': 'Claude Code, OpenAI Codex, Google Antigravity, OpenRouter, Ollama, LM Studio or any Anthropic-compatible '
              'endpoint, per task. When one runs out of quota, the task moves to the next.',
    'price': 'Free. You bring your own model account (a subscription, an API key or a local model) and pay for the '
             'server: from about $24 a month, about $48 for the recommended 4 vCPU and 8 GB.',
    'selfhost': 'Yes, that is the only way it runs. There is no hosted Taskdesk service.',
    'source': 'Yes, MIT license.',
    'reach': 'Web app, desktop apps (macOS, Windows, Linux), iPhone (public beta on TestFlight), Android, and chat on '
             'WhatsApp, Telegram, Slack, Discord or email.',
    'beyond': 'A browser with your saved sign-ins, logins and payment cards from your password manager (approved by '
              'you per use), SMS codes, mail and calendar, MCP connectors, schedules and long-running Bots.',
}

# Things that are true of Taskdesk on every page and that a fair comparison has to say.
TASKDESK_COSTS = [
    'You run the server yourself: install, updates and backups are yours.',
    'Taskdesk is in beta. It changes fast and not everything works perfectly yet.',
    'Agents run with bypass permissions as their own Linux user, not in a fresh sandbox per task. They act with your '
    'real accounts, so read the <a href="../security.html">security page</a> first.',
]

PRODUCTS = [
    dict(
        slug='devin', name='Devin', full='Devin',
        desc='Taskdesk vs Devin: self-hosted, open-source agents next to a hosted AI software engineer. Where each '
             'runs, models, pricing, with sources.',
        intro='Devin is a hosted AI software engineer: you hand it tickets from Slack, Teams, Linear or Jira and it '
              'works in its own cloud workspace. Taskdesk runs agents on a server you own, with the model accounts you '
              'already have, and also handles work outside code.',
        cells={
            'what': ('An autonomous AI software engineer that writes, runs and tests code, with its own shell, IDE and '
                     'browser.', ['intro']),
            'runs': ('Devin Cloud, hosted by Cognition. Enterprise can deploy in your own virtual private cloud (VPC).',
                     ['pricing']),
            'models': ('Frontier models from OpenAI, Anthropic, Google and others on Pro and up; limited models on Free.',
                       ['pricing']),
            'price': ('Free $0, Pro $20 a month, Max $200 a month, Teams $80 a month flat for up to 100 members, '
                      'Enterprise custom.', ['pricing']),
            'selfhost': ('VPC deployment on the Enterprise plan.', ['pricing']),
            'source': ('A commercial hosted product; no open-source license is listed.', ['pricing']),
            'reach': ('Web app, Slack and Teams threads, Linear and Jira tickets, an API and a CLI.', ['intro']),
            'beyond': ('Focused on software engineering.', ['intro']),
        },
        better=[
            'Nothing to install or operate: Devin is a managed service.',
            'Ready-made team features: SAML/OIDC SSO on Teams, SCIM and role-based access on Enterprise.',
            'Built around engineering tickets, with Slack, Teams, Linear and Jira as first-class ways in.',
        ],
        pick_them='Your work is mostly engineering tickets, you want a managed service with SSO and support, and you '
                  'do not want to run a server.',
        pick_us='You want agents on your own machine with the model subscriptions you already pay for, the code '
                'open, and work that also reaches into your browser, mail and other accounts.',
        sources={
            'pricing': ('Devin pricing', 'https://devin.ai/pricing'),
            'intro': ('Devin docs: introduction', 'https://docs.devin.ai/get-started/devin-intro'),
        },
    ),
    dict(
        slug='openai-codex', name='OpenAI Codex (cloud)', full='OpenAI Codex cloud',
        desc='Taskdesk vs OpenAI Codex cloud tasks: where they run, models, plans and self-hosting, and how Taskdesk '
             'can run Codex with your ChatGPT plan. With sources.',
        intro='Codex cloud runs coding tasks on OpenAI\'s infrastructure, each in its own workspace, as part of a '
              'ChatGPT plan. Taskdesk is not a replacement for the Codex agent: it can run Codex as one of its engines, '
              'on your own server, next to Claude Code and others.',
        cells={
            'what': ('Coding tasks that run in the cloud, from investigating bugs to building features. Each task '
                     'has its own workspace.', ['cloud']),
            'runs': ('OpenAI\'s cloud. Tasks keep working while your computer is asleep.', ['cloud']),
            'models': ('OpenAI\'s models, through a ChatGPT plan.', ['pricing']),
            'price': ('Included in ChatGPT Plus ($20 a month), Pro (from $100 a month) and Business ($20 per user a '
                      'month billed yearly, $25 monthly); Enterprise and Edu on request. API-key use has no cloud '
                      'features.', ['pricing']),
            'selfhost': ('The cloud docs describe no self-hosted option. The Codex CLI runs on your own machine.',
                         ['cloud', 'cli']),
            'source': ('The Codex CLI is open source (Apache-2.0). Codex cloud is a hosted service.', ['cli']),
            'reach': ('Web, CLI, IDE extension and iOS.', ['pricing']),
            'beyond': ('Focused on code, with repositories from GitHub or GitLab and per-environment network '
                       'settings.', ['cloud']),
        },
        better=[
            'Zero setup: connect a repository and start, no server to run.',
            'A fresh workspace per task with network settings you control per environment.',
            'Included in a ChatGPT plan many people already have, with first-party support from OpenAI.',
        ],
        pick_them='You work in OpenAI\'s models only, your tasks are code in a GitHub or GitLab repository, and you '
                  'want nothing to operate.',
        pick_us='You want Codex and other engines side by side, agents that use your browser, logins and other '
                'accounts, and everything on a machine you own. Taskdesk runs Codex through the Codex SDK with your '
                'ChatGPT plan.',
        sources={
            'cloud': ('Codex docs: cloud', 'https://learn.chatgpt.com/docs/cloud'),
            'pricing': ('Codex pricing', 'https://learn.chatgpt.com/docs/pricing'),
            'cli': ('openai/codex on GitHub (Apache-2.0)', 'https://github.com/openai/codex'),
        },
    ),
    dict(
        slug='claude-code-web', name='Claude Code on the web', full='Claude Code on the web',
        desc='Taskdesk vs Claude Code on the web: where sessions run, plans, self-hosted environments, and how '
             'Taskdesk runs Claude Code on your own server.',
        intro='Claude Code on the web runs Claude Code sessions on Anthropic\'s infrastructure, started from the '
              'browser, the Claude apps or the terminal. Taskdesk runs Claude Code too, through the Claude Agent SDK '
              'with your own Claude account, but on your server and with more engines to pick from.',
        cells={
            'what': ('Claude Code sessions that run in the cloud and keep running after you close your laptop.',
                     ['web']),
            'runs': ('An isolated VM managed by Anthropic, or your organization\'s self-hosted environment.', ['web']),
            'models': ('Claude models.', ['web']),
            'price': ('Part of Pro, Max, Ultra and Team plans (and some Enterprise seats); counts toward your plan\'s '
                      'usage, no separate VM charge. Pro is $20 a month ($17 billed yearly), Max from $100 a month.',
                      ['web', 'pricing']),
            'selfhost': ('Self-hosted environments are in public beta on Team and Enterprise. Sessions then run on '
                         'your hosts, while the control plane and the conversation stay with Anthropic.',
                         ['selfhosted']),
            'source': ('Claude Code is proprietary; use is subject to Anthropic\'s Commercial Terms.', ['license']),
            'reach': ('Browser, the Claude mobile and desktop apps, and the terminal.', ['web']),
            'beyond': ('Focused on code. Cloning repositories and creating pull requests in Anthropic-hosted '
                       'environments require GitHub.', ['web']),
        },
        better=[
            'Nothing to set up on Pro or Max: sessions start from claude.ai/code.',
            'Each session runs in an isolated VM; git credentials stay outside the sandbox behind a proxy.',
            'First-party: the newest Claude Code features arrive there first, and you can move a session between '
            'the web and your terminal.',
        ],
        pick_them='You use Claude only, your code is on GitHub, and you want a managed sandbox per session with '
                  'nothing to operate.',
        pick_us='You want Claude Code plus other engines that take over when one runs out of quota, your own '
                'CLAUDE.md files, skills and MCP servers on your own machine, and agents that also handle sign-ins, '
                'mail and payments.',
        sources={
            'web': ('Claude Code docs: use Claude Code in the cloud', 'https://code.claude.com/docs/en/claude-code-on-the-web'),
            'selfhosted': ('Claude Code docs: self-hosted environments', 'https://code.claude.com/docs/en/self-hosted-environments'),
            'pricing': ('Claude pricing', 'https://claude.com/pricing'),
            'license': ('anthropics/claude-code license', 'https://github.com/anthropics/claude-code/blob/main/LICENSE.md'),
        },
    ),
    dict(
        slug='cursor-background-agents', name='Cursor background agents', full='Cursor cloud agents',
        desc='Taskdesk vs Cursor background agents (now cloud agents): cloud VMs, models, plans and self-hosted '
             'machines, next to self-hosted Taskdesk.',
        intro='Cursor\'s background agents are now called cloud agents. They run in isolated cloud VMs and you start '
              'them from the desktop app, cursor.com/agents, Slack, GitHub, Linear or the API. Cursor\'s docs now '
              'live under the Grok Build name at docs.grok.com. Taskdesk runs agents on your own server instead.',
        cells={
            'what': ('Agents with the same fundamentals as Cursor\'s editor agents, running in the cloud with full '
                     'development environments. Formerly called Background Agents.', ['cloud']),
            'runs': ('Isolated VMs managed by Grok Build (Cursor).', ['cloud']),
            'models': ('A curated selection of models, with a choice of context window for some.', ['cloud']),
            'price': ('Billed at the selected model\'s rate against your plan. Needs Premium or higher, Teams or '
                      'Enterprise; seats are Premium $30, Super $100 or Ultra $200 per user a month. Free and Plus '
                      'do not include them.', ['cloud', 'pricing']),
            'selfhost': ('Self-Hosted Machines move tool execution to your machine; the agent loop, inference and '
                         'planning stay with Grok Build.', ['selfhosted']),
            'source': ('A commercial product; no open-source license is listed.', ['pricing']),
            'reach': ('Desktop app, cursor.com/agents, iOS, Android (web app), Slack, GitHub and Bitbucket comments, '
                      'Linear and an API.', ['cloud']),
            'beyond': ('Focused on code, with GitHub, GitLab, Bitbucket Cloud and Azure DevOps.', ['cloud']),
        },
        better=[
            'Tight fit with Cursor\'s editor: the same agent, rules and hooks, handed to the cloud.',
            'Many ways to start an agent: Slack, GitHub and Bitbucket comments, Linear, the API.',
            'Managed VMs with snapshots, network allowlists and private connectivity, and support for four git hosts.',
        ],
        pick_them='Your team already works in Cursor and wants the same agents running in managed VMs, started '
                  'from Slack, Linear or a pull request comment.',
        pick_us='You want to own where the agent loop runs, use the model subscriptions you already have across '
                'several engines, and have agents that also work outside the repository.',
        sources={
            'cloud': ('Cursor docs: cloud agents (now at docs.grok.com)', 'https://cursor.com/docs/cloud-agent'),
            'pricing': ('Grok Build docs: team pricing', 'https://docs.grok.com/build/agents-window/account/teams/pricing'),
            'selfhosted': ('Grok Build docs: self-hosted machines', 'https://docs.grok.com/build/agents-window/cloud-agent/self-hosted'),
        },
    ),
    dict(
        slug='manus', name='Manus', full='Manus',
        desc='Taskdesk vs Manus: a general AI agent in a hosted sandbox next to self-hosted, open-source Taskdesk. '
             'Where each runs, models, credits, with sources.',
        intro='Manus is a general AI agent: it works in a cloud sandbox with its own virtual computer and delivers '
              'research, websites, slides and more. Taskdesk runs agents such as Claude Code and Codex on your own server '
              'and lets them work in your browser, mail and accounts too, for code, admin and business jobs alike.',
        cells={
            'what': ('An autonomous general AI agent with its own computer that plans, executes and delivers work '
                     'products.', ['welcome']),
            'runs': ('A cloud sandbox: a virtual computer with internet access and a persistent file system. Manus '
                     'Studio (macOS, Windows) can also work on your own computer.', ['welcome', 'studio']),
            'models': ('Manus\'s own modes (Manus 2.0 Lite, 2.0, 2.0 Max). Manus Flex (beta) runs it with your own '
                       'API key from OpenAI, Anthropic, Google AI Studio, xAI or Meta.', ['pricing', 'flex']),
            'price': ('Free $0 with 300 credits a day, Pro $20 a month with 4,000 credits, Max $200 a month with '
                      '40,000 credits; 17% off when billed yearly.', ['pricing']),
            'selfhost': ('No self-hosted option is described; Manus Studio runs tasks on your own computer.',
                         ['studio']),
            'source': ('A commercial product; no open-source license is listed.', ['pricing']),
            'reach': ('Web, desktop app, mobile app, Slack and email.', ['pricing', 'llms']),
            'beyond': ('Research, slides, websites with hosting, images and video, connectors such as Gmail, Notion, '
                       'Slack and GitHub, and scheduled or triggered automations.', ['welcome', 'automations']),
        },
        better=[
            'Finished deliverables for non-developers: slides, websites with hosting and custom domains, video, '
            'research reports.',
            'Nothing to install: sign in and start, with a free daily allowance.',
            'Wide Research runs many agents in parallel across hundreds of sources.',
        ],
        pick_them='You want finished documents, sites and media without touching a terminal, and you are happy for '
                  'the work to run in Manus\'s cloud on credits.',
        pick_us='You want agents like Claude Code or Codex on your own server with your subscriptions, working in '
                'your own browser, logins and mail, and you want the source.',
        sources={
            'pricing': ('Manus pricing', 'https://manus.im/pricing'),
            'welcome': ('Manus docs: welcome', 'https://manus.im/docs/introduction/welcome'),
            'studio': ('Manus docs: Manus Studio', 'https://manus.im/docs/features/desktop'),
            'flex': ('Manus docs: Manus Flex', 'https://manus.im/docs/models/manus-flex'),
            'automations': ('Manus docs: automations', 'https://manus.im/docs/automations'),
            'llms': ('Manus docs index (Mail Manus, Slack)', 'https://manus.im/docs/llms.txt'),
        },
    ),
    dict(
        slug='conductor', name='Conductor', full='Conductor',
        desc='Taskdesk vs Conductor: two ways to run Claude Code, Codex and other agents in parallel with your own '
             'subscriptions. Where they run, cloud, pricing.',
        intro='Conductor and Taskdesk are the closest pair on this list: both run first-party agents such as Claude '
              'Code and Codex with your own subscriptions and keys. Conductor is a Mac app built around parallel '
              'workspaces, diffs and merges, with an optional cloud. Taskdesk is a self-hosted service built around '
              'an inbox of decisions.',
        cells={
            'what': ('A Mac app that runs Claude Code, Codex, Cursor, OpenCode, Muse Code and Antigravity in '
                     'parallel. Each task gets its own workspace, branch, terminal, diff and review path.', ['intro']),
            'runs': ('Your Mac; local sessions end when you close the app or shut down the Mac. Cloud workspaces run '
                     'in Vercel sandboxes (us-east-1).', ['faq', 'cloudfaq']),
            'models': ('The agents above, with your own subscriptions or API keys.', ['faq', 'home']),
            'price': ('Cloud workspaces are on Pro, Teams and Enterprise plans, with no extra fee for cloud compute '
                      'for now. The official site lists no plan prices we could cite.', ['cloudfaq']),
            'selfhost': ('Local workspaces run on your Mac. No self-hosted server is described.', ['faq']),
            'source': ('A commercial product from Meta; no open-source license is listed.', ['home']),
            'reach': ('macOS app, iOS app and the Conductor API.', ['home']),
            'beyond': ('Focused on code. Cloud workspaces support GitHub repositories only.', ['cloudfaq']),
        },
        better=[
            'A polished review loop for parallel coding: diff viewer, checks, pull requests and merge in one window.',
            'Multiplayer: share a workspace and prompt agents together in real time.',
            'Local sessions keep chat data on your Mac; a managed cloud is there when you want it.',
        ],
        pick_them='You code on a Mac, you want to run several coding agents side by side and review and merge their '
                  'diffs quickly, and you do not need agents to work while the Mac is off (or you use their cloud).',
        pick_us='You want agents that keep working on your own always-on server, answer their own routine '
                'questions, reach you on your phone or WhatsApp, and also work outside the repository.',
        sources={
            'home': ('Conductor', 'https://www.conductor.build/'),
            'intro': ('Conductor docs: introduction', 'https://docs.conductor.build/'),
            'faq': ('Conductor docs: FAQ', 'https://docs.conductor.build/faq'),
            'cloudfaq': ('Conductor docs: Cloud FAQ', 'https://docs.conductor.build/cloud/faq'),
        },
    ),
]

with open(root / 'security.html') as f:
    tpl = f.read()


def up(fragment):
    """Make the shared header and footer work one folder down: relative links get ../ in front."""
    def fix(m):
        attr, url = m.group(1), m.group(2)
        if re.match(r'^(https?:|//|mailto:|#|data:|\.\./)', url):
            return m.group(0)
        return f'{attr}="../{url[2:] if url.startswith("./") else url}"'
    return re.sub(r'(href|src)="([^"]*)"', fix, fragment)


HEADER = up(tpl[tpl.index('<header'):tpl.index('</header>') + len('</header>')].replace(' aria-current="page"', ''))
NOTICE = up(tpl[tpl.index('<p class="notice"'):tpl.index('</p>', tpl.index('<p class="notice"')) + 4])
FOOTER = up(tpl[tpl.index('<footer'):])


def page(path, title, desc, body, jsonld=None):
    url = f'{SITE}/{path}'
    t, d = html.escape(title), html.escape(desc, quote=True)
    ld = ''.join(f'<script type="application/ld+json">\n{json.dumps(x, indent=1)}\n</script>\n' for x in (jsonld or []))
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t} | Taskdesk</title>
<meta name="description" content="{d}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Taskdesk">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/icon.png">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#fafaf8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#141210" media="(prefers-color-scheme: dark)">
<link rel="icon" href="../icon.png" type="image/png">
<link rel="preload" href="../fonts/geist.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../site.css">
<link rel="stylesheet" href="../pages.css">
<link rel="stylesheet" href="../docs/docs.css">
{ld}</head>
<body>
{HEADER}
{NOTICE}
<main class="dpage">
  <div class="wrap doc-wrap">
{body}
  </div>
</main>
{FOOTER}'''


def refs(keys, order):
    return ''.join(f'<sup><a href="#src-{order.index(k) + 1}">{order.index(k) + 1}</a></sup>' for k in sorted(keys, key=order.index))


def lc(s):
    return s[0].lower() + s[1:]


def faq(p):
    """Two questions the sections above do not answer, shown on the page and repeated in the FAQPage data word for word."""
    return [
        ('What does Taskdesk cost?',
         'Taskdesk itself is free and open source under the MIT license. You bring your own model account and run it '
         'on your own server: from about $24 a month, about $48 for the recommended 4 vCPU and 8 GB, depending on '
         'the provider.'),
        ('What does it take to try Taskdesk?',
         'An Ubuntu 24.04 server and about 15 minutes, most of it waiting: paste the setup into the new machine\'s '
         'user data, then join it from the desktop or phone app with the code it prints. The welcome tour connects '
         f'your model account. Nothing about your {p["full"]} setup has to change.'),
    ]


def product_body(p):
    order = list(p['sources'])
    rows = '\n'.join(
        f'    <tr><th scope="row">{label}</th><td>{TASKDESK[k]}<sup><a href="#src-td">T</a></sup></td>'
        f'<td>{p["cells"][k][0]}{refs(p["cells"][k][1], order)}</td></tr>' for k, label in ROWS)
    better = ''.join(f'<li>{b}</li>' for b in p['better'])
    costs = ''.join(f'<li>{c}</li>' for c in TASKDESK_COSTS)
    srcs = '\n'.join(f'      <li id="src-{i + 1}"><a href="{p["sources"][k][1]}">{html.escape(p["sources"][k][0])}</a></li>'
                     for i, k in enumerate(order))
    qa = '\n'.join(f'    <h3>{html.escape(q)}</h3>\n    <p>{a}</p>' for q, a in faq(p))
    return f'''    <p class="doc-crumb"><a href="./">Compare</a> / {html.escape(p["name"])}</p>
    <article class="doc-body">
    <h1>Taskdesk vs {html.escape(p["name"])}</h1>
    <p class="lede">{p["intro"]}</p>
    <p class="cmp-asof">Facts about {html.escape(p["full"])} are as of {AS_OF}, from its official site and docs (sources below). Prices change; check the source before you decide.</p>
    <table class="cmp">
    <thead><tr><th scope="col"></th><th scope="col">Taskdesk</th><th scope="col">{html.escape(p["full"])}</th></tr></thead>
    <tbody>
{rows}
    </tbody>
    </table>
    <h2>Where {html.escape(p["full"])} {"are" if p["full"].endswith("agents") else "is"} better</h2>
    <ul>{better}</ul>
    <h2>What Taskdesk asks of you</h2>
    <ul>{costs}</ul>
    <h2>When to pick which</h2>
    <p class="cmp-pick"><b>Pick {html.escape(p["full"])}</b> when {lc(p["pick_them"])}</p>
    <p class="cmp-pick"><b>Pick Taskdesk</b> when {lc(p["pick_us"])}</p>
    <h2>Questions</h2>
{qa}
    <h2>Sources</h2>
    <ol class="cmp-src">
{srcs}
    </ol>
    <p id="src-td">T: the Taskdesk column is from the <a href="{README}">Taskdesk README</a> on GitHub.</p>
    </article>
    <p class="doc-meta">Checked {CHECKED}. Something wrong or out of date? <a href="{REPO}/issues">Open an issue</a> and we'll fix it.</p>'''


def faq_ld(p):
    return {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
        {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq(p)]}


def plain(s):
    return re.sub(r'<[^>]+>', '', s)


def short(p):
    s = p['desc'].split(': ', 1)[-1]
    return s[0].upper() + s[1:]


def site_pages():
    """For scripts/docs.py: (path, title, one line) of every comparison page, the hub first."""
    out = [('compare/', 'Compare', 'Taskdesk compared with Devin, Codex cloud, Claude Code on the web, '
                                   'Cursor background agents, Manus and Conductor, with sources.')]
    out += [(f'compare/taskdesk-vs-{p["slug"]}.html', f'Taskdesk vs {p["name"]}', short(p)) for p in PRODUCTS]
    return out


def main():
    out = root / 'compare'
    out.mkdir(exist_ok=True)
    keep = {'index.html'}
    for p in PRODUCTS:
        name = f'taskdesk-vs-{p["slug"]}.html'
        keep.add(name)
        (out / name).write_text(page(f'compare/{name}', f'Taskdesk vs {p["name"]}', p['desc'], product_body(p),
                                     [faq_ld(p)]))
    for f in out.iterdir():
        if f.name not in keep:
            f.unlink()
            print('removed', f.name)

    rows = '\n'.join(
        f'    <tr><th scope="row"><a href="taskdesk-vs-{p["slug"]}.html">{html.escape(p["full"])}</a></th>'
        f'<td>{plain(p["cells"]["runs"][0])}</td><td>{plain(p["cells"]["source"][0])}</td></tr>' for p in PRODUCTS)
    items = '\n'.join(
        f'      <li><a href="taskdesk-vs-{p["slug"]}.html"><b>Taskdesk vs {html.escape(p["name"])}</b>'
        f'<span>{html.escape(short(p))}</span></a></li>' for p in PRODUCTS)
    hub = f'''    <h1>Compare Taskdesk</h1>
    <p class="lede">How Taskdesk differs from other ways to run AI agents in the background, and where the others are the better choice. Every claim about another product links to its official site or docs, as of {AS_OF}.</p>
    <p class="cmp-intro">Taskdesk runs agents such as Claude Code and Codex on a server you own, with your own model accounts, and brings you only the decisions that need you. It is free and open source (MIT). Most products below are hosted services: less to operate, less control. Several of them run the same agents Taskdesk runs, so they are not always either/or.</p>
    <table class="cmp">
    <thead><tr><th scope="col"></th><th scope="col">Where the agent runs</th><th scope="col">Open source</th></tr></thead>
    <tbody>
    <tr><th scope="row">Taskdesk</th><td>{plain(TASKDESK["runs"])}</td><td>{plain(TASKDESK["source"])}</td></tr>
{rows}
    </tbody>
    </table>
    <ul class="doc-list">
{items}
    </ul>
    <p class="doc-meta">Checked {CHECKED}. Each page lists its sources. Something wrong or out of date? <a href="{REPO}/issues">Open an issue</a>.</p>'''
    (out / 'index.html').write_text(page('compare/', 'Compare Taskdesk',
        'Taskdesk compared with Devin, Codex cloud, Claude Code on the web, Cursor, Manus and Conductor: where each '
        'runs, models, pricing, self-hosting. With sources.', hub))
    print(f'{len(PRODUCTS)} comparison pages')


if __name__ == '__main__':
    main()

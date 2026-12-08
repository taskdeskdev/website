# taskdesk.dev

The website of [Taskdesk](https://github.com/taskdeskdev/taskdesk): plain HTML, CSS and JavaScript, no build step.

Open `index.html` through any static server (`python3 -m http.server`) to try a change.

A push to `main` deploys to GitHub Pages (`.github/workflows/deploy.yml`). The site also serves a few files that live in
the app repository and are pulled in at deploy time: `/install.sh` (its `scripts/bootstrap.sh`), `/linux/` (its
`deploy/linux`) and `/rpm/` (the dnf repodata of the newest desktop release). A scheduled run every 10 minutes picks up
changes there.

`film/` holds the animations of the home page and the launch film. MIT licensed, like the app.

## Docs, sitemap and llms.txt

`docs/` is built from the app repository's Markdown by `scripts/docs.py` and committed, so the deploy stays without a
build step. Only the pages listed in `docs-published.txt` go out, in small waves (search engines prefer steady new
pages to one big drop). The same run writes `sitemap.xml` and `llms.txt`. After changing the list or the app's docs:
`python3 scripts/docs.py --app <checkout of taskdeskdev/taskdesk master>`.

## Changelog

`changelog/` (page and RSS feed `changelog/feed.xml`) is built from the app repository's GitHub releases by
`scripts/changelog.py`. The deploy workflow builds it again on every run (the 10-minute schedule included), so the live
page follows a new release without a commit; the committed copy is the fallback. Run `python3 scripts/changelog.py` to
refresh it here. Lines in release notes that look private are left out and reported, never published.

## Comparison pages

`compare/` (Taskdesk vs Devin, Codex cloud, Claude Code on the web, Cursor background agents, Manus, Conductor) is built
by `scripts/compare.py` from the data at its top; every claim about another product carries a source link and the date
it was checked. After a change: `python3 scripts/compare.py`, then `scripts/docs.py` (it lists the pages in
`sitemap.xml` and `llms.txt`).

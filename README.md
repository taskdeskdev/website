# taskdesk.dev

The website of [Taskdesk](https://github.com/taskdeskdev/taskdesk): plain HTML, CSS and JavaScript, no build step.

Open `index.html` through any static server (`python3 -m http.server`) to try a change.

A push to `main` deploys to GitHub Pages (`.github/workflows/deploy.yml`). The site also serves a few files that live in
the app repository and are pulled in at deploy time: `/install.sh` (its `scripts/bootstrap.sh`), `/linux/` (its
`deploy/linux`) and `/rpm/` (the dnf repodata of the newest desktop release). A scheduled run every 10 minutes picks up
changes there.

`film/` holds the animations of the home page and the launch film. MIT licensed, like the app.

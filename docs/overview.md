# Taskdesk documentation

## Install

Pick one:

- **The desktop app (recommended start).** Download it for macOS or Linux ([README](https://github.com/taskdeskdev/taskdesk/blob/master/README.md#get-started)); it runs Taskdesk on your computer, a welcome tour connects your model account, and Taskdesk's setup session does the rest. Windows connects to a server for now.
- **Your own server (recommended for the full experience).** Taskdesk runs on a Linux server (Ubuntu 24.04) with its own private network (no Tailscale account needed), agents keep working while your computer sleeps, and you use it from the web, the desktop app and your phone. The setup session of a desktop-app install walks you through it; or one line or a cloud-init file: [deploy.md](self-host.html). Every detail: [SETUP.md](https://github.com/taskdeskdev/taskdesk/blob/master/SETUP.md), "Server".

Let an AI agent install the desktop app from one prompt: [AGENTS-SETUP.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/AGENTS-SETUP.md). How each setup is protected: [security-model.md](security-model.html).

## Concepts

- **Task:** one agent session (Claude Code, Codex, Antigravity, or a model through OpenRouter or a local server) with one goal. It runs in the background until it is done or needs you, and survives restarts.
- **Card:** how an agent stops. A **question card** asks you something (options, a text field, commands, an approval); a **done card** gives a summary, links, screenshots or a video, and next steps. Spec: [cards.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/cards.md).
- **Needs you:** the list of tasks waiting for you. Everything else works without you; the orchestrator answers the simple stops itself.
- **Scheduled** (formerly Workflows): tasks that run on a schedule, for example a daily check. They show a card only when something needs you. Set one up without an agent: turn on **Repeat** on the New task screen (⇧⌘E: every day, weekday, week, month, or your own cron, at most once an hour); the first run is now. The Scheduled page (G F) lists every schedule with its next and last run, and Run now (R), Pause/Resume (P), Edit schedule (S) and Delete (⌫ twice).
- **First start:** a short tour (where your agents run: your own server, recommended, or this computer; your name, everyday work or software development, your model account, on a Mac computer use and its permissions), then a setup task that walks you through the rest with a checklist next to it (⇧S): on a server GitHub if you write software, security, passwords and the phone app; on a computer a server after all, GitHub if you write software, mail and calendar, Chrome for agents, the phone app or WhatsApp, dictation. When everything is set up or skipped, it asks what to start with.
- **Places:** where an agent runs: this machine, another machine over SSH, or (from a server) your own computer (Mac, Windows or Linux). "Auto" picks one per task.
- **Connectors:** MCP servers that give agents access to other services (GitHub, Linear, Google, ...). Taskdesk's kit adds and signs them in; protected connectors need your Face ID per task.
- **Server browser:** on a server, a Chrome that agents use for web work, with a live view you can watch and click in. Website logins come from Taskdesk's own vaults ([passwords.md](passwords.html)) or your password manager: 1Password, Bitwarden or KeePassXC ([logins.md](logins.html)); Chrome on a Mac: [chrome.md](chrome.html).
- **To-dos:** your own list, plus what done cards left for you ([todos.md](todos.html)).

## More

- [recipes.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/recipes.md): worked examples to copy, starting with a daily GitHub check that costs nothing on quiet days
- [mesh.md](mesh.html): the Taskdesk network: your devices reach the server with a join code, no VPN app
- [passwords.md](passwords.html): Taskdesk's own password manager for logins, cards and one-time codes
- [deploy.md](self-host.html): your own server in one step (cloud-init or one command), with the providers and sizes
- [hosted.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/hosted.md): hosted Taskdesk (pilot): the operator's script that creates a customer's private server and its join code
- [security-model.md](security-model.html): who can reach Taskdesk, what agents can see, what leaves the machine
- [server-parity.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/server-parity.md): what works on a server compared with a local install
- [iphone.md](iphone.html): build the iPhone and iPad app with your own Apple ID, pair it, push (optional)
- [android.md](android.html): the Android app (Google Play coming soon, internal test until then): build it, pair it, push
- [logins.md](logins.html): website logins, payment cards and SMS codes for agents
- [bots.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/bots.md), [whatsapp.md](whatsapp.html), [todos.md](todos.html)
- [webhooks.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/webhooks.md): incoming webhooks: per-person secret URLs that start a task (or optionally reply to one) from CI, alerts, or forms
- [channels.md](messengers.html): the assistant's own bot or mailbox in Telegram, Slack, Discord or email, next to WhatsApp: how to connect each one, who may write to it, privacy
- [inbox.md](inbox.html): the Inbox: Gmail and Slack messages from other people in one list, each conversation with its own agent that sorts it and drafts a reply
- [memory.md](memory.html): one memory that every model shares: what a note holds, the modes, Claude Code's own memory, the nightly run, sync with your computer
- [voice-transcription.md](voice-transcription.html): which models turn voice messages and dictation into text, on a server and on a Mac, and the settings for them
- [github-app.md](github-app.html): your own GitHub App for the agents' GitHub sign-in instead of Taskdesk Agents (recommended for production self-hosting): how to register it, its permissions, what changes
- [bug-reports.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/bug-reports.md): report a bug or an idea from any app, as a GitHub issue or privately to the team: what a report holds, what is masked, where it goes
- [devservers.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/devservers.md): dev servers in `.taskdesk/launch.json`: Taskdesk starts, restarts and stops them, and the preview's Start server button
- [care.md](care.html): how Taskdesk keeps itself healthy: updates, failures repaired at once, the nightly care run, reports to the Taskdesk project

## For contributors

- [design-system.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/design-system.md): the design system: tokens, shared parts, the gallery `#/design` and the checks (lint, audit, screenshots)
- [ui.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/ui.md): the UI rules for the web, desktop and phone apps: buttons, form controls, colors, type sizes, screenshots in PRs
- [session-reattach.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/session-reattach.md): the design that keeps agent sessions on a shared server running through a deploy, and its trade-offs
- [onboarding-research.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/onboarding-research.md): what the setup checklist takes from other tools' onboarding
- [RELEASING.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/RELEASING.md): versions, update channels, releases
- [maintainers/](https://github.com/taskdeskdev/taskdesk/blob/master/docs/maintainers): for the people who build and release Taskdesk: the Android app's plan and Play release ([android.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/maintainers/android.md)), TestFlight and the App Store ([iphone.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/maintainers/iphone.md)), the voice model tests ([voice-transcription.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/maintainers/voice-transcription.md)), why agents use Chrome DevTools ([chrome.md](https://github.com/taskdeskdev/taskdesk/blob/master/docs/maintainers/chrome.md))
- [CLAUDE.md](https://github.com/taskdeskdev/taskdesk/blob/master/CLAUDE.md) and [.claude/rules/](https://github.com/taskdeskdev/taskdesk/blob/master/.claude/rules): the map of the code and one note per feature (written for coding agents, useful for people too)
- [CONTRIBUTING.md](contributing.html), [SECURITY.md](https://github.com/taskdeskdev/taskdesk/blob/master/SECURITY.md)

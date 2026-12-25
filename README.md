<div align="center">
  <img src="assets/icon.svg" width="88" alt="Deskburrow mascot" />
  <h1>Deskburrow</h1>
  <p><strong>A little home for your AI team.</strong></p>
  <p>An original desktop workbench for operating Codex, Claude Code and compatible Cursor ACP chats, alongside local activity observation.</p>
  <p>Local first · Original illustrated office · Honest connection status</p>
  <p>
    <a href="https://github.com/waqas-rashid1/deskburrow/actions/workflows/checks.yml"><img src="https://github.com/waqas-rashid1/deskburrow/actions/workflows/checks.yml/badge.svg" alt="Build and test checks" /></a>
    <img src="https://img.shields.io/badge/version-0.3.0_preview-d97757" alt="Version 0.3.0 preview" />
    <img src="https://img.shields.io/badge/built_with-Electron_%2B_React-47848f" alt="Built with Electron and React" />
  </p>
  <p>
    <a href="#run-locally">Get started</a> ·
    <a href="docs/workbench.md">Workbench guide</a> ·
    <a href="docs/compatibility.md">Compatibility</a> ·
    <a href="docs/plan.md">Product plan</a> ·
    <a href="https://github.com/waqas-rashid1/deskburrow/issues/new/choose">Report an issue</a>
  </p>
</div>

> **0.3.0 preview:** This is a functioning desktop foundation, not a certified production release. Linux desktop and synthetic connector end-to-end checks are recorded in [validation](docs/validation.md). Real installed provider versions, macOS, and Windows still require qualification.

![Deskburrow team office with synthetic agents and a pending approval](docs/team-office-preview.png)

*The screenshot shows clearly labelled demo data, not real provider sessions.*

## Your AI team, in view

Deskburrow brings coding-agent activity into an illustrated desktop office and a functional chat workbench. See which instances are working, which need your input, and which have failed. Keep the conversation moving with approvals, answers, diagnosis requests, and follow-up prompts from the same desktop UI.

- **A workspace with its own identity:** original characters and office scenes, a custom workspace name, accents, themes, and reduced-motion controls.
- **Control where supported:** operate chats through provider runtimes; observe external sessions through local hooks.
- **Visible collaboration:** inspect reported child agents, handoffs, tool activity, and failures without treating missing events as success.
- **Explicit human decisions:** review supported approvals and forms in context; keep provider authentication in its browser flow.

## Operate provider chats

Open **Workbench → choose a provider → Connect**, choose a project folder, and create a chat. Send tasks, inspect streamed work and file changes, answer questions, approve or decline actions, interrupt a turn, and send follow-up prompts in the same conversation. Multiple controlled chats can run independently.

The default **Team office** gives each chat and reported child agent a selectable desk. Search by agent, filter by project or work state, and open the attention queue to reach pending decisions and failures. The adjacent conversation panel keeps the prompt composer visible; **Chat view** offers a compact list alternative.

Reported subagents have their own instance cards and directed handoffs. Failures show an error face, output, a suggested next step, and a button that sends an agent diagnosis request. Workbench supports selected/typed answers and nested MCP forms and external authorization flows; unsupported requests are never auto-approved.

Resume an existing local thread by ID after stopping its use in other clients. This resumes stored context through Deskburrow's runtime; it does not attach to another desktop app's running process. See [Workbench setup and boundaries](docs/workbench.md).

![Workbench with a test-only collaboration and failure scenario](docs/workbench-preview.png)

*The Workbench screenshot uses a test protocol peer to demonstrate request routing and error presentation. It is not a real model-generated task.*

## What you can do in the desktop UI

- Review, install, and remove observation hooks for each provider. Existing configuration is backed up; unrelated settings and hooks are preserved.
- See mixed-provider project rooms, agent details, received tool/file activity, and a bounded in-memory timeline.
- Filter by provider, search projects, switch between the office and an accessible list, and inspect an agent.
- Open a real project's folder (with confirmation) and copy its session ID.
- Mute project notifications, dismiss completed observations, use a pinned compact window, and return from the tray.
- Set a workspace name, choose light/dark appearance and an accent, reduce motion, and hide private names.
- Export a privacy-safe SVG activity card. It contains only counts, never paths, project names, or session IDs.
- Explore an isolated demo without installing hooks or changing agent settings.

Approvals, prompts, cancellation, and resumption are available for controlled provider chats in Workbench. External hook observations remain read-only. Codex may require a hook trust review in its own interface. Deskburrow never bypasses that review.

## Run locally

Requirements: **Node.js 22+**, npm, and a graphical desktop. Control requires an installed compatible provider runtime and its sign-in. Codex was live-tested with CLI 0.180.0; Claude/Cursor live qualification is pending. Provider software is installed separately. Node is also needed by the lightweight hook forwarder after packaging.

```sh
git clone https://github.com/waqas-rashid1/deskburrow.git
cd deskburrow
npm ci
npm start
```

Use **Connections → Review connection → Apply connection**, then start a new local agent session. Codex users must review and trust the installed hooks. The card displays **Event received** only after an actual callback reaches the collector.

The browser-only UI preview runs with `npm run dev`. It can explore demo data and appearance, but cannot install hooks or perform native desktop actions.

## Compatibility

- **Claude control:** official Agent SDK adapter with default permissions, questions, tool activity, history, and reported child transcripts. Live-account qualification pending.
- **Cursor control:** ACP v1 adapter with negotiated session, permission and authentication capabilities. Requires a compatible `agent acp` executable; not every Cursor release is guaranteed.
- **Claude Code CLI / local Claude Desktop Code observation:** adapter for documented lifecycle, tool, permission, and subagent hooks. Desktop's bundled runtime is independently versioned. Real-version qualification is pending.
- **Codex CLI / local desktop:** adapter for documented local hooks. Requires supported runtime and trusted hooks. Hosted tools and cloud-orchestrated sessions are outside coverage.
- **Cursor editor:** conservative passive profile for prompt, post-tool, edit, completion, and session events. Permission-decision hooks are intentionally not installed, so it does not report universal approval waits or guaranteed subagent starts.
- **Cursor CLI:** experimental. Exact hook coverage must be tested on the installed version; desktop parity is not assumed.
- **SSH, WSL, containers, cloud sessions:** not qualified in this preview. Local file access does not prove local orchestration.

See [compatibility](docs/compatibility.md) for the exact boundaries and verification scenarios.

## How it works

Provider hooks launch a short-lived Node forwarder. It strips prompts, arguments, results, and other content before submitting allowlisted metadata to an authenticated loopback collector. A deterministic state engine updates the sandboxed Electron renderer through a narrow preload bridge.

Hook activity is memory-only (up to 200 agent observations and 500 timeline entries). Workbench separately displays conversation content in memory and atomically saves controlled-chat references and drafts; providers own their conversation history. Preferences and the endpoint credential are stored in Electron's local user-data directory. Existing provider settings receive timestamped backups when changed. No analytics or remote fonts are used. Controlled prompts use your provider account through its runtime.

An agent becomes **Status unknown** after two minutes without new evidence. This does not mean it stopped. **Turn complete** does not prove its task succeeded. Parallel tools and subagents are tracked independently where identifiers are supplied.

## Development and verification

```sh
npm test                 # reducers, configuration edits, collector, executable forwarder
npm run build            # TypeScript checks + production renderer
npm run test:office      # team office interactions; synthetic browser bridge
npm run test:ui          # local Chrome; set CHROME_PATH if needed
npm run test:desktop     # native Electron; isolated temporary provider settings
npm run test:workbench   # native controls against an explicit test protocol peer
npm run package:linux    # unsigned Linux AppImage, never auto-published
npm run package:dir      # unpacked app for local testing
```

The UI/native regression checks use synthetic events and temporary settings. A separate real Codex 0.180.0 conversation, follow-up, and resume check passed; see validation for its limits. They must not be described as certification of actual Claude, Codex, or Cursor installations. Packaging dependencies use explicit patched overrides; the lockfile is committed.

## Uninstall

1. In Connections, disconnect each configured provider. Restart those provider sessions to reload hooks.
2. Quit Deskburrow from the tray or application menu.
3. Remove the app. Optional: remove its local user-data directory after disconnecting.

If the app cannot start, remove only hook commands that point to Deskburrow's `hook.mjs` and `endpoint.json`. Do not overwrite newer settings with an old whole-file backup. Backups are deliberately left next to provider settings.

## Production release gates

Real provider qualification, signed/notarized installers where applicable, operating-system smoke tests, package review, and supported-version documentation are required before removing the preview label. An explicit check/download/install updater and signed-draft release workflow are implemented; signed releases and end-to-end update qualification need release credentials and platform testing. The current UI groups exact working-directory paths; worktree-aware canonical grouping and remote relays remain planned.

See [the product plan](docs/plan.md), [security](SECURITY.md), [brand guide](docs/brand.md), and [release checklist](docs/releasing.md).

## Contributing and support

Bug reports, compatibility results, documentation improvements, and focused pull requests are welcome. Start with the [contribution guide](CONTRIBUTING.md) and [support guide](SUPPORT.md). Use the [issue forms](https://github.com/waqas-rashid1/deskburrow/issues/new/choose) to include the runtime and operating-system details needed to reproduce a problem.

For security concerns, follow the [private reporting instructions](SECURITY.md#reporting). Do not attach credentials, private prompts, or unredacted conversation logs to public issues.

## Ownership

Original application maintained for **waqas-rashid1/deskburrow**. No code or artwork was forked from Agent Office. This repository is currently **UNLICENSED**; a public open-source license has not been selected. Third-party components retain their respective licenses; see [notices](THIRD_PARTY_NOTICES.md).

Deskburrow is an independent project and is not affiliated with or endorsed by OpenAI, Anthropic, or Cursor. Provider names identify compatibility targets.

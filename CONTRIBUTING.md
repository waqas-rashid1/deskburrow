# Contributing to Deskburrow

Deskburrow is a preview desktop workbench. Contributions should make real agent work easier to understand and operate while preserving provider permissions and accurate connection status.

## Before you start

Search existing issues and read the [compatibility boundaries](docs/compatibility.md). For a substantial feature or new runtime adapter, open an issue describing the user workflow, the official integration surface, and how it can be verified. Small documentation fixes can go straight to a pull request.

This repository is currently **UNLICENSED**. Public visibility does not grant an open-source license. Do not add third-party code or assets without identifying their license and updating the notices where appropriate. A public project license remains an owner decision.

## Local setup

Use Node.js 22+, npm, and a graphical desktop:

```sh
npm ci
npm start
```

`npm run dev` opens a browser-only UI preview. Native controls require Electron. Provider software and sign-in are separate requirements; use a disposable project for live integration checks.

## Make a focused change

- Describe the user-visible problem and keep unrelated formatting or dependency upgrades out of the change.
- Preserve the boundary between passive observations and controlled chats. Never claim attachment to another client's active process when only stored context is resumed.
- Keep provider permissions intact. Unsupported or stale approval requests must fail closed; private reasoning must not enter the UI or logs.
- Keep credentials out of source, screenshots, fixtures, and issue reports. Use synthetic transcripts and clearly label demo data.
- Preserve keyboard access, text status labels, light/dark contrast, and reduced motion. Do not rely on an agent's face or color alone to convey a failure.
- Update user documentation when setup, behavior, or compatibility changes. Distinguish a protocol fixture passing from a live runtime being qualified.

## Verify the change

Run the checks relevant to your change:

```sh
npm test
npm run build
npm run test:ui          # browser interface; local Chrome required
npm run test:desktop     # native observation hooks and settings
npm run test:workbench   # controlled chats against test protocol peers
```

Native checks need a graphical session; Linux CI uses `xvfb-run`. Tests use temporary settings and synthetic protocol peers where documented. Do not make an Electron sandbox bypass a default launcher option.

Documentation-only changes need link, spelling, and factual checks. For runtime changes, include meaningful regression coverage and state which provider versions and operating systems were actually tested. See [validation](docs/validation.md).

## Pull requests

Explain the problem, resulting behavior, verification, and remaining limits. Include a screenshot for a visible UI change using demo data or a redacted disposable workspace. Keep commits free of generated installers, local configuration, and credentials.

Be respectful and specific in reviews. Discuss behavior and evidence rather than people. Report vulnerabilities through [SECURITY.md](SECURITY.md), not a public issue or pull request containing exploit details.

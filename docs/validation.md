# Preview validation

Validation date: 2026-12-24. Version: 0.1.0.

## Completed locally

- Linux x64, Node.js 22.22.3, Electron 45.8.2.
- `npm test`: all 16 tests passed. Coverage includes metadata filtering, composite identities, concurrent tool and permission state, stale observations, independent children, bounded memory, JSONC preservation, backups, concurrent edits, unknown schema rejection, linked-settings rejection, loopback authentication, and the actual forwarding executable online/offline.
- `npm run build`: strict TypeScript and production Vite build passed.
- `npm run test:ui`: demo/list/inspector, keyboard dismissal, privacy, browser connection boundary, themes, reduced motion, responsive width, and compact mode passed; no page errors.
- `npm run test:desktop`: real Electron window with isolated provider settings passed. Verified the renderer security preferences, preload calls, concurrent preference saves, all three install → executable hook → collector → visible observation paths, compact always-on-top, and hook removal.
- The same native checks passed against `release/linux-unpacked/deskburrow`, validating the packaged app and bundled hook extraction.
- `npm run package:linux`: unsigned Linux x64 AppImage built successfully. The unpacked application was exercised; AppImage mounting itself was not tested.
- `npm audit --audit-level=high`: zero reported vulnerabilities across the installed dependency tree at validation time.

The automated desktop launcher uses a test harness and does not establish operating-system sandbox enforcement. The app configures renderer sandboxing, context isolation and disabled Node integration; release-machine verification remains required.

## Not yet qualified

No real Claude Code, Codex, or Cursor session was used for this validation. Synthetic events validate Deskburrow's plumbing, not provider compatibility. No existing user provider settings were changed.

Windows and macOS build/desktop checks, actual provider versions, AppImage mounting on target distributions, code signing, notarization, remote environments, and accessibility testing with a screen reader remain pending. GitHub CI results should be checked separately; this document records local results only.

## First trial

1. Install Node.js 22+ and launch the Linux preview (mark the AppImage executable if needed).
2. Explore the demo first; it is clearly separated from live activity.
3. Open Connections, review and apply one provider connection.
4. Start a new local provider session. Complete any provider hook trust review.
5. Submit a small task in the source application. Confirm that Deskburrow shows an event received and the correct project.
6. Exercise tool execution, completion, and a permission request where supported. Cursor's passive profile does not promise permission tracking.
7. Disconnect from Deskburrow, restart the provider session, and confirm unrelated settings still work.

Record the OS, provider name/version, launch surface (CLI or desktop), and observed behavior when reporting a problem. Do not include tokens or private prompt contents.

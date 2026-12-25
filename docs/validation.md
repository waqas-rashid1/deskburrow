# Workbench validation — 0.3.0

Date: December 25, 2026 (Asia/Karachi).

Implemented across the six requested areas: Claude SDK and Cursor ACP adapters alongside Codex, provider-isolated IDs and approvals, reported child events and transcript discovery, nested JSON Schema forms, external authorization and provider sign-in controls, provider session/transcript browsing, atomic references/drafts recovery, diagnosis submission and editable fix follow-ups, cross-platform native CI, unsigned packages, credential-gated signed draft releases, and explicit update controls.

Verified locally:

- 40 automated tests covering existing observation behavior and the new provider adapters, permission boundaries, child routing, private-reasoning filtering, forms, URL validation, history cursors and provider switching during requests.
- Existing browser office/appearance/privacy checks and native hook install → forwarder → collector → UI checks also passed with isolated provider settings.
- TypeScript/production renderer build and production dependency audit (zero known vulnerabilities at test time).
- Native Linux Workbench test through actual Electron main/preload and stdio: approval, selected/typed answers, child failure, diagnosis submission, same-chat follow-up, nested object/array/alternative forms, provider switching, private display, and persisted draft/reference recovery after restart without approval replay, including migration of older Codex references.
- Packaged Linux Workbench test passed with the same isolated protocol peer.
- Real Codex CLI 0.180.0: new conversation, correct response, context-preserving follow-up, separate-process resume and paged public item history (four public items). No project modification or tool execution was requested.
- Installed Claude executable and official SDK loaded; SDK session listing worked. Authentication status reported signed out, so no model-account conversation was attempted.
- Linux x64 AppImage and deb packages built; deb installation on a clean OS and AppImage mounting still need qualification.

Not yet verified: live Claude conversation/approvals, any installed Cursor ACP runtime, real multi-agent model events beyond the protocol fixtures, every external login/form variant, Windows/macOS desktop results until their CI jobs complete, Apple Silicon, signed/notarized releases, and update-over-existing-install. Cursor CLI is absent on this machine. Signing/notarization credentials have not been supplied.

The signed release workflow intentionally fails when credentials are absent. The local host's previously approved Chromium sandbox exception remains a local testing constraint; no release launcher adds that exception. Package generation and Electron preference checks do not prove OS sandbox enforcement.

Primary API references and precise provider boundaries are in compatibility.md and workbench.md. Historical 0.2/0.1 evidence follows and is not new 0.3 certification.

---

# Workbench validation — 0.2.0

Date: December 25, 2026 (Asia/Karachi).

- 27 automated tests passed, including independent controlled chats, same-thread follow-up, duplicate/stale decision rejection, typed input, permission-subset grants, MCP form validation, child instances/handoffs, reasoning exclusion and disconnect behavior.
- TypeScript and production build passed. Dependency audit reported zero vulnerabilities.
- Browser observation UI and native hook-install/forwarder/collector/UI regression checks passed.
- Native Workbench UI checks passed through the actual Electron preload, main process and stdio transport with a test-only protocol peer: two independent chats, explicit command approval, selected and typed answers, child failure, tool output, diagnosis draft, follow-up routing, and private display.
- The same Workbench check passed against the packaged Linux executable.
- Linux x64 AppImage built. Temporary packaging was moved to `/tmp` because the project filesystem was nearly full. No unrelated user files were removed.
- Real Codex CLI 0.180.0: initialize and account availability verified without printing credentials. A harmless real conversation in an isolated test directory completed, its follow-up retained context in the same thread, and a separate app-server process successfully resumed it and loaded four history items.

The real conversation did not invoke tools or modify project files. Live multi-agent spawning and real approval/form variants remain to be qualified; those paths currently have native protocol-peer and unit coverage. Windows/macOS desktop behavior remains unqualified.

The preceding GitHub run passed Ubuntu and Windows checks; macOS was cancelled because a hosted ARM runner could not be acquired. CI now uses the documented macOS 15 Intel image, independent matrix completion, current checkout/setup actions, and adds a Linux native Workbench check. See the current Actions run for its actual result.

The local user-approved preview launch uses `--no-sandbox` due to the host's unavailable Chromium sandbox. This is not a production recommendation and does not disable the Codex workspace sandbox.

See [Workbench instructions](workbench.md) for trial steps, privacy, request limits and provider boundaries.

---

# Preview validation

## 0.3.0 CI regression repair · 2026-12-25

- Reproduced a fast provider completion followed by a delayed send acknowledgement that erased a newly typed follow-up. The native regression now exercises that ordering; edited drafts survive the previous send completing.
- Registered the application quit handler before loading the renderer so an early quit cannot be intercepted as a tray-hide action. A load cancelled by an intentional quit no longer opens a blocking startup-error dialog.
- Added bounded Electron cleanup with Windows process-tree termination for crash recovery and explicit handling of already-terminated processes. Cleanup failures surface rather than leaving an unresolved wait.
- Local Linux validation: 45 unit tests, the TypeScript/production build, and native Workbench approval/input/form/provider-switch/restart checks passed. The initial restricted runner could not open collector sockets; the full suite passed with the required local process/socket access.
- Native shutdown checks invoke Deskburrow’s Quit menu after returning from the inspector call, then await actual process exit. They do not force a successful result when graceful shutdown times out.
- CI retains native failure screenshots from its isolated test workspace. Windows, Linux, and macOS results are reported by the [Checks workflow](https://github.com/waqas-rashid1/deskburrow/actions/workflows/checks.yml); synthetic runtime tests do not establish live provider compatibility or release signing.

## Archived 0.1.0 validation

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

## Team office redesign — 2026-12-25

- Original SVG office and selectable desks added to Workbench, with project/search/state filters, attention queue, reported handoff paths, and a persistent conversation composer.
- `npm run test:office` passed against an explicitly synthetic browser bridge: six mixed-provider/child/observed desks, scoped approval and follow-up routing, project and text filters, inspector, view switch, privacy, light appearance, reduced motion, and no horizontal overflow at 1100/900/760/550px.
- Production TypeScript/Vite build, all 45 unit tests, existing browser UI checks, native desktop checks, and native Workbench controls passed locally on Linux. Native checks use isolated test profiles and protocol peers; they do not establish live Claude/Cursor compatibility.
- README preview is labelled synthetic and contains no user conversations.

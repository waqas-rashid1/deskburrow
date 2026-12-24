# Security and privacy

Deskburrow combines a local observation tool with an explicit provider control clients. It is not a complete audit system.

## Boundaries

- The renderer uses context isolation, sandboxing, no Node integration, a restrictive content policy, and an explicit IPC allowlist. IPC handlers validate their sender. Remote navigation and pop-up windows are denied.
- The collector listens only on IPv4 loopback, requires a random bearer credential, rejects Origin-bearing requests, and bounds request size and connection count. The renderer never receives the credential.
- Hook forwarding is metadata-only. Prompts, code, shell arguments, tool outputs, email addresses, and reasoning are not retained. File paths and project names can still be sensitive.
- Provider setup previews the target file and event list. Existing config contents are never sent to the renderer. Settings are parsed as JSONC, backed up, updated atomically, and rechecked for changes since preview. Symlinked/nonregular settings and unknown Cursor schemas are refused.
- Disconnect removes owned commands only. It does not restore old settings over new changes.
- Cursor's permission-decision hooks are excluded. Claude/Codex hooks return no permission decision. Monitoring does not auto-approve any source action.
- An unavailable collector causes the forwarder to exit successfully within its short deadline. It does not block work intentionally.
- Project paths come from provider metadata. The app asks before opening a local directory. It never evaluates a path as shell code.

## Workbench controls

- Codex runs as a child process over private stdio, without a shell or an exposed control port. Executable selection uses a native file picker.
- Codex chats request workspace-write sandboxing and on-request approvals. Claude uses default permission mode; Cursor uses its negotiated runtime policy. Existing provider allow rules can permit actions without new prompts. Deskburrow never uses approval bypass flags for the provider.
- Decisions are scoped by server request ID, thread and turn. Resolved/stale decisions cannot be submitted again. Disconnect invalidates pending decisions.
- Permission acceptance returns only requested fields, for the current turn. Session-wide blanket acceptance and policy amendments are not exposed.
- Commands, responses, diffs and tool output are rendered as text, never executable HTML. Raw reasoning events are dropped.
- Oversized approval details cannot be accepted through a shortened preview. Unsupported requests are rejected or exposed with decline/cancel only.
- Closing the window keeps the tray process running. Quitting during controlled work asks before interrupting the active turns.
- The local test environment required an explicitly user-approved `--no-sandbox` Electron launch. This disables Chromium process isolation for that launch; it does not change the Codex workspace sandbox. Release builds do not add this flag automatically.

## Storage

Displayed events and received Workbench transcripts are memory-only. Draft prompts are persisted locally. Workbench also saves runtime selection and controlled-chat references (ID/title/folder/parent), and drafts in a private `control.json`. Provider runtimes persist their own conversation history. Preferences, the forwarding script, and a mode-0600 endpoint credential live in Electron's user-data directory (OS filesystem semantics apply). Configuration backups live beside the provider settings. All these locations are local; diagnostic reports should exclude credentials and private paths.

The observation adapters do not read existing transcripts or databases. Workbench can resume explicitly selected Codex threads and page through their history through the official API; Claude uses official SDK transcript helpers. It never scrapes provider databases. Authorization URLs require native consent and strict HTTP(S) validation; no embedded provider webview receives credentials. Restart never replays prompts or approvals. Deskburrow has no telemetry or remote synchronization; controlled prompts are sent to the provider through its runtime.

## Limitations

Local malware or another process running as the same user can access user-owned files. Loopback authentication is not a defense against a compromised desktop account. Hooks can miss events, runtimes differ, and some tools do not expose callbacks. Absence of an event is not evidence of safety, completion, or inactivity.

## Reporting

Do not post tokens, prompts, source contents, or exploitable sensitive details in public issues. Use GitHub private vulnerability reporting if enabled for this repository. If unavailable, open a minimal issue asking the maintainer for a private contact channel without including the vulnerability details.

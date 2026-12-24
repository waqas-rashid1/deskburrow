# Security and privacy

Deskburrow is a local observation tool, not a permission manager or complete audit system.

## Boundaries

- The renderer uses context isolation, sandboxing, no Node integration, a restrictive content policy, and an explicit IPC allowlist. IPC handlers validate their sender. Remote navigation and pop-up windows are denied.
- The collector listens only on IPv4 loopback, requires a random bearer credential, rejects Origin-bearing requests, and bounds request size and connection count. The renderer never receives the credential.
- Hook forwarding is metadata-only. Prompts, code, shell arguments, tool outputs, email addresses, and reasoning are not retained. File paths and project names can still be sensitive.
- Provider setup previews the target file and event list. Existing config contents are never sent to the renderer. Settings are parsed as JSONC, backed up, updated atomically, and rechecked for changes since preview. Symlinked/nonregular settings and unknown Cursor schemas are refused.
- Disconnect removes owned commands only. It does not restore old settings over new changes.
- Cursor's permission-decision hooks are excluded. Claude/Codex hooks return no permission decision. Monitoring does not auto-approve any source action.
- An unavailable collector causes the forwarder to exit successfully within its short deadline. It does not block work intentionally.
- Project paths come from provider metadata. The app asks before opening a local directory. It never evaluates a path as shell code.

## Storage

Event state is memory-only. Preferences, the forwarding script, and a mode-0600 endpoint credential live in Electron's user-data directory (OS filesystem semantics apply). Configuration backups live beside the provider settings. All these locations are local; diagnostic reports should exclude credentials and private paths.

The application does not read existing transcripts or provider databases. It observes new events after configuration and trust. It has no telemetry or remote synchronization.

## Limitations

Local malware or another process running as the same user can access user-owned files. Loopback authentication is not a defense against a compromised desktop account. Hooks can miss events, runtimes differ, and some tools do not expose callbacks. Absence of an event is not evidence of safety, completion, or inactivity.

## Reporting

Do not post tokens, prompts, source contents, or exploitable sensitive details in public issues. Use GitHub private vulnerability reporting if enabled for this repository. If unavailable, open a minimal issue asking the maintainer for a private contact channel without including the vulnerability details.

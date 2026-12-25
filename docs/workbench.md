# Workbench — 0.3.0 preview

Deskburrow controls its own provider connections. It does not inject prompts into a different desktop window or take over that window's live process. Existing sessions must be stopped in their original client and explicitly resumed here.

## Connect and work

1. Choose Codex, Claude, or Cursor (ACP). Use Choose executable if the provider command is not on the desktop application's PATH.
2. Connect. Codex launches `app-server`; Claude uses the official Agent SDK with the selected installed Claude executable; Cursor launches `agent acp` and must negotiate ACP version 1.
3. Use Sign in where offered. Codex opens its official OAuth flow after a native host confirmation. Claude starts `claude auth login`. Cursor exposes agent-owned authentication methods from initialization. Terminal/env-var authentication methods still require the provider's setup. Passwords are never collected by Deskburrow.
4. Choose a project folder and create a chat. Each provider retains its own context and billing. Codex requests workspace-write/on-request; Claude uses default permissions; Cursor's runtime owns its policy. Provider settings may already allow some operations without asking.
5. Send prompts, inspect reported tools, answer questions and permission requests, interrupt, and send follow-ups. Different provider connections can remain active together. Disconnect affects only the selected provider; active work requires confirmation.

## Team office

Workbench opens in Team office. Every controlled chat, reported child and external observation gets a desk with its provider and current status. Select a desk to inspect its conversation; external observations open a read-only inspector. Child desks link back to their parent for supported controls.

Use project and text filters to focus the room, or select Working, Need attention and Turns complete to filter by state. The attention queue links directly to requests and failures. Handoff arrows reflect reported relationships, not inferred conversations. Unknown activity remains unknown.

The conversation panel has an independently scrolling context area and a persistent prompt composer. Expand Team details for child controls and complete handoff information. Switch to Chat view for the conversation list. New chat opens project setup; provider history remains available above the office. Private display hides the entire workbench. Themes and reduced motion also apply to the office.

## Child agents and errors

Subagents receive separate cards and links when reported. Codex collaboration events, Claude task events/transcript helpers, and ACP child-session announcements feed these views. Nested children remain parent-owned. Hidden activity cannot be reconstructed. Private reasoning is excluded.

Refresh child visibility discovers Claude's saved child transcripts, or reloads Codex history for reported relationships. Browse transcript can inspect those child transcripts when accessible. ACP children stream automatically; the protocol forbids directly resuming them. Cursor therefore reports this limitation rather than pretending to attach.

Failed tools display an error face and reported output. **Ask agent to diagnose** sends a real diagnosis prompt to the same chat (or its parent) once idle. It requests causes, evidence and numbered fixes before changes. This uses the normal provider permissions; it is not a separate security sandbox. **Prepare follow-up from this guidance** puts a proposed fix into the composer for editing and explicit sending. Nothing executes a generated repair command automatically.

## Forms and authorization

Questions support explicit option selection and typed answers. MCP forms support nested objects, arrays, scalar enums, numeric bounds, required fields, standard formats, and oneOf/anyOf choices. Main-process JSON Schema validation checks submissions. Depth/size limits apply. References, regex schemas, unrenderable object shapes and unsupported requests fail closed; decline/cancel remain available.

URL requests display their destination and require native confirmation before opening the system browser. Remote URLs must use HTTPS; credential-bearing and executable URLs are refused. After completing the external step, the user returns and acknowledges it. The provider verifies authorization itself. Browser closure is not treated as approval. Provider pages are not embedded in an Electron webview.

## History and recovery

Browse provider history pages through the selected provider's sessions; filtering searches loaded results. Codex transcript pages use `thread/items/list` (older runtimes can fall back to turns); Claude uses official SDK session/subagent history helpers. ACP replays available history on load, with separate session listing only when advertised. It does not promise arbitrary transcript pagination.

The live timeline holds the most recent 300 items per chat. Transcript pagination is separate, so earlier provider records remain browsable. Individual displayed outputs have size limits. No feature can recover material already removed by the provider.

Runtime choices, up to 100 chat references, child relationships and drafts are saved atomically in private `control.json`. On restart the cards return disconnected, with no pending permissions and no automatic prompt replay. Reconnect the appropriate provider, inspect history, and explicitly resume. Incomplete work is not labeled successful. Drafts are local plaintext protected by OS account permissions; use Private display when sharing your screen.

## Qualification

Codex CLI 0.180.0 has a recorded live conversation/follow-up/resume check. Claude and Cursor adapters have contract tests; live Claude testing requires sign-in, and live Cursor testing requires an installed compatible ACP executable. A successful simulated test is not provider certification. No parity claim is made for every Claude Desktop, Codex Desktop, Cursor IDE, remote, WSL or container configuration.

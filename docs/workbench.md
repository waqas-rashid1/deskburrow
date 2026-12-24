# Two-way workbench — 0.2.0 preview

Deskburrow now has two independent integration modes. Workbench controls Codex threads through a private stdio app-server process. The burrow and Activity retain metadata-only hook observation for external Claude Code, Codex, and Cursor sessions. An observation card never silently becomes a controllable session.

## Start working

1. Open **Workbench** and **Connect Codex**. The default executable is `codex` on PATH. **Choose executable** selects an installed native Codex executable if PATH is unavailable. Selecting a program means it will run as your user; choose only a trusted installed runtime.
2. Choose a project directory and **Create chat**. New chats use workspace-write sandboxing and on-request approval. The provider's own configuration and managed policy still apply.
3. Send a task. Replies, commands, command output, file changes, plans, and reported agent handoffs appear in the chat.
4. Answer questions, choose options, approve once, decline, or cancel in the relevant request card. No response is pre-submitted or automatically approved. Permission grants are limited to the requested scope and current turn.
5. Send the next prompt after completion. It targets the same thread, so Codex retains context. Independent chats can run concurrently.
6. Use **Interrupt** to stop a running turn. A failed tool retains its output and shows an error face and a suggested next step. **Draft a diagnosis request** prepares a follow-up for review; it does not send or retry automatically.

Codex uses its existing authentication and may consume the signed-in account's allowance. Deskburrow does not collect provider credentials. If authentication is missing, sign in to the selected runtime using the provider's supported login flow; this preview does not implement an embedded login UI.

## Existing chats

Enter a local thread ID or select a previously controlled chat. Stop using that thread in other clients first and confirm the native resume dialog. This starts a session for the stored thread in Deskburrow's runtime; it does not attach to another desktop process. Runtime versions, accounts, homes, and environments must match sufficiently to access that thread.

The runtime owns conversation persistence. Deskburrow saves only the selected executable and up to 100 controlled-chat references (ID, title, working directory) in `control.json`, mode 0600 where supported. Displayed conversation content stays in memory. Resume requests the most recent 20 turns through the official API; this is not an unlimited transcript browser.

## Instances and collaboration

Instance cards and directed handoffs are derived from `collabAgentToolCall`, compatible `collabToolCall`, and `subAgentActivity` events. Sender, receiver, delegated prompt, reported status, and available child results are shown. No animation invents inter-agent messages. Child details depend on what the runtime emits; a reported instance is not proof that all its internal events were delivered. Parent and child completion remain independent. Guide subagents through their parent chat.

## Input coverage

Supported: command and file-change approvals, turn-scoped permission grants, request-user-input options and typed answers, and basic MCP forms with string/boolean/number/integer fields, string enums, required fields and simple length/range limits.

Complex or nested MCP schemas, URL-based elicitation, dynamic tool execution, authentication/attestation requests, and unrecognized protocol requests are not auto-accepted. Unsupported forms expose decline/cancel. Oversized approval details are rejected rather than silently shortened and approved. Known request IDs expire when resolved, interrupted, completed, or disconnected.

## Failure and privacy behavior

Unexpected disconnect clears pending decisions, marks affected chats disconnected, and requires explicit resumption. A timed-out turn-start has an unknown outcome; inspect/resume before retrying. There are no automatic retries. A failed tool can appear within a completed turn; completion is not a claim that the task succeeded.

Private display hides Workbench content and controls. Raw reasoning events are excluded from the view and store. Commands, diffs, prompts, responses, and tool output can contain private information, so avoid sharing screenshots without reviewing them.

## Verified boundary

Validated on Linux with Codex CLI **0.180.0**: live handshake, a harmless real conversation, a same-thread follow-up with retained context, and resumption/history loading. Native UI tests exercise decisions, typed input, subagent events and errors with an explicit test-only protocol peer. Real multi-agent spawning and every live approval variant have not been qualified yet.

Claude and Cursor remain observation-only in 0.2.0. Windows/macOS control, remote sessions, reconnecting to an existing desktop process, exhaustive transcript pagination, and embedded provider login are not qualified.

Protocol reference: [official Codex app-server documentation](https://learn.chatgpt.com/docs/app-server). The installed runtime's generated types were checked during development; runtime versions can differ.

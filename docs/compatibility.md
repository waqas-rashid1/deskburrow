# 0.3.0 control support

- Codex: app-server create/resume, prompts, interruption, requests, live events, session listing, paged item history and reported child relationships. Live CLI 0.180.0 conversation/context tests are recorded in validation.md.
- Claude: official Agent SDK adapter with tool permission callbacks, AskUserQuestion, MCP elicitation, streaming public text, task events and SDK session/subagent history. Installed CLI detected locally but signed out; actual account operation remains unqualified.
- Cursor: ACP v1 negotiation, new/load/list when supported, prompts/cancel, once-only permission decisions, elicitation and announced child events. No local Cursor runtime is installed for live verification. The Cursor documentation endpoint currently redirects to a differently branded CLI; this implementation does not silently substitute that provider.
- Existing desktop windows: hooks observe their activity; Workbench can explicitly resume compatible stored sessions after they stop in their original client. It does not control another window's running process.

Hook setup is independent of controlled chats. Unsupported runtime capabilities are reported as unavailable. See workbench.md and validation.md for exact scope.

# Compatibility and confidence

Research baseline: December 24, 2026. “Documented” describes provider documentation; “tested” below describes Deskburrow's own synthetic tests. No provider build has yet been certified by a live user trial.

## Implemented profiles

### Claude Code

Events: SessionStart, UserPromptSubmit, PreToolUse, PostToolUse, PostToolUseFailure, PermissionRequest, PermissionDenied, SubagentStart, SubagentStop, Stop, SessionEnd.

Target: user `~/.claude/settings.json` (or the native Windows home equivalent). Existing hook groups are merged. Local Desktop Code shares settings with CLI, but its runtime can differ. Ordinary Claude chat and Cowork are not included.

### Codex

Events: SessionStart, UserPromptSubmit, PreToolUse, PostToolUse, PermissionRequest, SubagentStart, SubagentStop, Stop, Interrupt, SessionEnd.

Target: `$CODEX_HOME/hooks.json`, falling back to `~/.codex/hooks.json`. This is a local hook integration. Hook trust is required; the application does not bypass it. Tool hooks do not cover every hosted tool or direct MCP App action. A desktop session orchestrated in the cloud is outside this integration even if it can access local files.

### Cursor

Events: sessionStart, beforeSubmitPrompt, postToolUse, postToolUseFailure, afterFileEdit, subagentStop, stop, sessionEnd.

Target: `~/.cursor/hooks.json`, schema version 1. The adapter intentionally excludes preToolUse, beforeShellExecution, beforeMCPExecution, beforeReadFile, and subagentStart because those participate in permission decisions. Prompt submission returns only the provider's continue response. Other observed events have no decisions or follow-up prompts.

Consequences: no guaranteed running-tool start, approval-wait signal, or subagent-start signal for Cursor. Completed subagents may first appear at completion. CLI compatibility is experimental and version-specific. Newer documentation redirects do not prove older CLI support.

## Observation desktop controls

Implemented: connection preview/install/remove, activity inspector, exact-directory grouping, filtering, notification settings and project mute, private display, themes, compact pinned window, open project folder, copy session ID, dismiss terminal observations, privacy-safe count card export.

Workbench adds the controlled operations described above. Observation cards cannot approve source-app requests. Cross-provider task orchestration, source-app deep links, remote collection, worktree canonicalization and token/cost accounting remain outside this milestone.

## User qualification checklist

Record product and runtime versions, OS, local/cloud mode, hook scope, and whether hook trust was completed. For each provider, test a new session, an ordinary tool call, parallel tools, a subagent, completion, interruption, denied/granted permissions when supported, application restart, and a missing collector. Compare against the source app. Mark unsupported event classes explicitly.

## Sources

- https://code.claude.com/docs/en/hooks
- https://code.claude.com/docs/en/desktop#shared-configuration
- https://learn.chatgpt.com/docs/hooks
- https://cursor.com/docs/agent/hooks
- https://cursor.com/changelog/2-4

Local observation is conditional on the exact installed version and environment. OS builds are separately qualified; a packaging success is not a compatibility certification.

## Control protocol references

- https://learn.chatgpt.com/docs/app-server
- https://code.claude.com/docs/en/agent-sdk/typescript
- https://code.claude.com/docs/en/agent-sdk/user-input
- https://code.claude.com/docs/en/agent-sdk/sessions
- https://agentclientprotocol.com/protocol/v1/session-setup
- https://agentclientprotocol.com/protocol/v1/subagents
- https://agentclientprotocol.com/protocol/v1/authentication
- https://agentclientprotocol.com/protocol/v1/elicitation

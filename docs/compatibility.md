# 0.2.0 control support

Codex Workbench now adds two-way control through app-server: create/resume, prompts, interruption, streamed work, reported subagents and handoffs, scoped approvals, and questions/forms. Live conversation/follow-up/resume verified with Codex CLI 0.180.0 on Linux. This does not attach to another client's live process. See [workbench.md](workbench.md) and [validation.md](validation.md).

Claude/Cursor and externally running chats keep the observation-only scope below. Hook setup is independent of Workbench and is not required for controlled chats.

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

## Native desktop controls

Implemented: connection preview/install/remove, activity inspector, exact-directory grouping, filtering, notification settings and project mute, private display, themes, compact pinned window, open project folder, copy session ID, dismiss terminal observations, privacy-safe count card export.

Not implemented: approve/deny tool actions, send prompts, cancel/restart/resume sessions, cross-provider orchestration, source-app deep links, transcript history, remote collection, worktree canonicalization, token/cost accounting.

## User qualification checklist

Record product and runtime versions, OS, local/cloud mode, hook scope, and whether hook trust was completed. For each provider, test a new session, an ordinary tool call, parallel tools, a subagent, completion, interruption, denied/granted permissions when supported, application restart, and a missing collector. Compare against the source app. Mark unsupported event classes explicitly.

## Sources

- https://code.claude.com/docs/en/hooks
- https://code.claude.com/docs/en/desktop#shared-configuration
- https://learn.chatgpt.com/docs/hooks
- https://cursor.com/docs/agent/hooks
- https://cursor.com/changelog/2-4

Local observation is conditional on the exact installed version and environment. OS builds are separately qualified; a packaging success is not a compatibility certification.

import { EventEmitter } from 'node:events';

export const PROVIDERS = ['claude', 'codex', 'cursor'];
const clean = (v, max = 240) => typeof v === 'string' ? v.replace(/[\x00-\x1f\x7f]/g, '').slice(0, max) : '';
const events = {
  SessionStart: 'session-start', sessionStart: 'session-start',
  UserPromptSubmit: 'turn-start', beforeSubmitPrompt: 'turn-start',
  PreToolUse: 'tool-start', PostToolUse: 'tool-end', postToolUse: 'tool-end',
  PostToolUseFailure: 'tool-error', postToolUseFailure: 'tool-error',
  PermissionRequest: 'attention', PermissionDenied: 'denied',
  SubagentStart: 'agent-start', SubagentStop: 'agent-end', subagentStop: 'agent-end',
  Stop: 'turn-end', stop: 'turn-end', Interrupt: 'interrupted',
  SessionEnd: 'session-end', sessionEnd: 'session-end', afterFileEdit: 'file-edit',
};

// An allowlist keeps prompts, commands, results and reasoning out of state.
export function normalize(provider, p) {
  if (!PROVIDERS.includes(provider) || !p || typeof p !== 'object' || Array.isArray(p)) return null;
  const kind = events[p.hook_event_name];
  const sessionId = clean(p.parent_conversation_id || p.conversation_id || p.session_id, 160);
  if (!kind || !sessionId) return null;
  const cwd = clean(p.cwd || p.workspace_roots?.[0], 1024);
  return {
    provider, sessionId, kind, cwd,
    agentId: clean(p.agent_id || p.subagent_id, 160) || 'main',
    agentType: clean(p.agent_type || p.subagent_type, 80),
    tool: clean(p.tool_name, 100),
    toolId: clean(p.tool_use_id || p.tool_call_id, 160),
    file: clean(p.file_path || p.tool_input?.file_path, 1024),
    outcome: ['completed', 'aborted', 'error'].includes(p.status) ? p.status : '',
  };
}

export class Observatory extends EventEmitter {
  constructor({ clock = Date.now, staleMs = 120_000, maxSessions = 200 } = {}) {
    super(); this.clock = clock; this.staleMs = staleMs; this.maxSessions = maxSessions;
    this.sessions = new Map(); this.timeline = []; this.lastSeen = {}; this.counter = 0;
  }
  ingest(provider, payload) {
    const e = normalize(provider, payload);
    if (!e) return false;
    const now = this.clock();
    const key = `${provider}:${e.sessionId}:${e.agentId}`;
    let s = this.sessions.get(key);
    if (!s) {
      if (this.sessions.size >= this.maxSessions) {
        const oldest = [...this.sessions.values()].sort((a,b) => a.updatedAt-b.updatedAt)[0];
        this.sessions.delete(oldest.id);
      }
      s = { id: key, provider, sessionId: e.sessionId, agentId: e.agentId,
        label: e.agentType || (e.agentId === 'main' ? 'Main agent' : 'Subagent'),
        cwd: e.cwd, status: 'observed', tool: '', files: [], startedAt: now,
        updatedAt: now, tools: new Map(), waiting: new Map(), seen: false };
      this.sessions.set(key, s);
    }
    if (e.cwd) s.cwd = e.cwd;
    if (e.agentType) s.label = e.agentType;
    s.updatedAt = now; this.lastSeen[provider] = now;
    const toolKey = e.toolId || e.tool || 'unknown';
    if (e.kind === 'session-start') s.status = 'observed';
    if (['turn-start', 'agent-start'].includes(e.kind)) { s.status = 'active'; s.seen = false; }
    if (e.kind === 'tool-start') { s.tools.set(toolKey, e.tool || 'Tool'); s.tool = e.tool; s.status = 'working'; }
    if (e.kind === 'attention') { s.waiting.set(toolKey, e.tool); s.status = 'attention'; }
    if (['tool-end', 'tool-error', 'denied'].includes(e.kind)) {
      s.tools.delete(toolKey);
      // Requests lacking a call id can only be matched by tool name.
      s.waiting.delete(toolKey);
      if (e.tool) s.waiting.delete(e.tool);
      s.tool = [...s.tools.values()].at(-1) || e.tool;
      s.status = e.kind === 'tool-end' ? (s.tools.size ? 'working' : 'active') : 'error';
    }
    if (e.kind === 'file-edit') s.status = 'active';
    if (['turn-end', 'agent-end', 'session-end', 'interrupted'].includes(e.kind)) {
      s.status = e.kind === 'session-end' ? 'ended' : e.kind === 'interrupted' || e.outcome === 'aborted' ? 'interrupted' : e.outcome === 'error' ? 'error' : 'completed';
      s.tools.clear(); s.waiting.clear(); s.tool = '';
    }
    if (s.waiting.size) s.status = 'attention';
    if (e.file && !s.files.includes(e.file)) s.files = [...s.files.slice(-19), e.file];
    this.timeline.unshift({ id: ++this.counter, at: now, provider, session: key, kind: e.kind, tool: e.tool, file: e.file });
    this.timeline.length = Math.min(this.timeline.length, 500);
    this.emit('change', this.snapshot());
    return true;
  }
  snapshot() {
    const now = this.clock();
    return { sessions: [...this.sessions.values()].map(({ tools, waiting, ...s }) => ({
      ...s, status: ['active','working','attention','observed'].includes(s.status) && now-s.updatedAt > this.staleMs ? 'unknown' : s.status,
      runningTools: [...tools.values()], waitingTools: [...waiting.values()],
    })), timeline: this.timeline, lastSeen: { ...this.lastSeen }, now };
  }
  dismiss(id) {
    const s = this.sessions.get(id);
    if (!s || !['completed','ended','interrupted'].includes(s.status)) return false;
    this.sessions.delete(id); this.emit('change', this.snapshot()); return true;
  }
}

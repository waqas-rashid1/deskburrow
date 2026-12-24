# Branded Cross-Provider Agent Office — Product and Implementation Plan

**Product name:** Deskburrow
**Research date:** December 24, 2026
**0.3.0 implementation update:** Three provider adapters, explicit permission/input routing, child events/transcript discovery, nested forms, external browser authorization, session/history pagination where exposed, atomic reference/draft recovery, agent diagnosis and guided follow-ups are implemented. Cross-platform native CI, unsigned previews, a credential-gated signed draft release workflow, deb packaging and explicit updater controls are added. Live Claude/Cursor qualification, signed releases, update testing, Apple Silicon and clean-OS sandbox verification remain gates. Attaching to another desktop app’s live process is not implemented. See workbench.md and validation.md for exact evidence.

**Document status:** Product roadmap; an initial desktop preview is implemented. See README and compatibility.md for actual shipped scope.
**Approach:** Original branded desktop product inspired by the agent-office concept; not a fork of Agent Office
**Product priorities:** Distinctive visual identity, useful live monitoring, and broad verified compatibility

## 1. Executive decision

Build feasibility is strong for a local, read-only monitor of Claude Code, Codex, and Cursor coding sessions. A single interface can present projects, sessions, observed tools, subagents, completion, and supported attention requests. Each provider needs its own connector and compatibility tests.

The defensible promise is **one place to observe supported local agent sessions**, not universal access to every chat in every desktop application. The location of agent orchestration, installed software version, hook configuration, and organization policy determine compatibility.

Branding is a primary product objective alongside useful monitoring. The office experience should be recognizable in screenshots, enjoyable to keep open, and coherent across the app icon, characters, rooms, onboarding, compact window, documentation, and future website. The original reference demonstrates the appeal of presenting agent activity as an inhabited workspace. Our product should develop its own recognizable world around a broader set of providers.

**Positioning:** “Your AI team, together in one workspace.” This is a proposed positioning line, not a finalized product name or a claim that agents collaborate across providers.

The recommended first release should:

- Support local Claude Code CLI and Claude Desktop Code sessions.
- Support local Codex CLI and desktop sessions where lifecycle hooks are available and trusted.
- Support Cursor desktop/editor agents, with Cursor CLI enabled only for verified versions and event subsets.
- Make an original, animated office the default experience, with an equally useful accessible list view.
- Include a coherent brand system, two appearance modes, customizable workspace identity, and a safe presentation mode.
- Show explicit limitations and connection evidence for every connector.
- Run locally, with Linux as the first validation environment and macOS/Windows as subsequent test targets.
- Never issue approvals, change prompts, or control agents as part of monitoring.

This plan is based on official documentation and selected Agent Office source inspection. No end-to-end compatibility tests have been performed. No provider/version combination is certified by this document.

## 2. Problem and intended users

Developers running multiple coding agents repeatedly switch between terminals and desktop windows to learn which session needs attention. Nested subagents make this harder: a parent may appear active while a helper waits, fails, or finishes unnoticed.

The product should reduce that supervision overhead. Its primary users are developers who run several local coding sessions across multiple providers, use subagents, or leave agents working while doing another task.

The visual identity is also part of the value: a recognizable workspace can make a single session enjoyable to follow and make multi-agent work easier to demonstrate. Utility and branding should reinforce each other. Characters and room objects must communicate real state while giving the product a memorable personality.

### Success criteria

- A screenshot is recognizable as this product without relying on third-party provider logos.
- Users can personalize their workspace without losing the product’s visual consistency.
- The default office experience is attractive enough to feature in demonstrations and launch materials.
- A short, clearly labelled demo shows the product’s value without exposing real project information.

- A user can identify the provider, project, and last observed state of a session without opening its original application.
- Explicit permission requests are surfaced when a connector supports them.
- A quiet or disconnected session is not falsely presented as definitely working or definitely finished.
- Monitoring failures do not alter agent permissions or materially delay work.
- Users can connect and remove integrations without losing existing configuration.
- Unsupported capabilities are visible rather than silently approximated.

## 3. Evidence and terminology

Use four evidence levels throughout development and release notes:

1. **Documented:** official documentation describes the capability.
2. **Inferred feasible:** the documented interface appears sufficient, but the intended behavior has not been tested.
3. **Verified:** a named product version, operating system, execution mode, and scenario passed a reproducible test.
4. **Unsupported or unverified:** the capability is absent, outside scope, or has insufficient evidence.

“Desktop” means a particular coding surface and execution mode, not all activity inside an application. Claude Desktop Code, ordinary Claude chat, and Cowork are distinct surfaces. Similarly, a Codex desktop window may display a local or cloud-orchestrated session.

“Working” should mean evidence of an active turn or tool, not a claim about hidden model reasoning. “Finished” should describe a completed turn or agent, not prove that the user's overall objective was achieved.

## 4. Compatibility assessment

### 4.1 Claude Code CLI

**Assessment:** Strong documented foundation; end-to-end validation required.

The hook reference exposes session lifecycle, prompt submission, tool activity, permission requests, subagent starts/stops, and other events. Common fields include session identity and working directory; supported agent events provide agent identifiers. These are suitable for a passive monitor. [S1]

Proposed integration:

- Register provider-native hooks in an appropriate user or project scope.
- Translate only required metadata into the monitor's event format.
- Preserve provider behavior by following each hook's output contract.
- Use explicit agent identifiers where available; never invent parent relationships.

Validate concurrent tools, interrupted turns, background agents, resumption, worktrees, and permission resolution. An event indicating a request is not enough to prove when that request was resolved.

### 4.2 Claude Desktop Code — local sessions

**Assessment:** Explicitly documented shared hook configuration with CLI; strong candidate for the first release.

Anthropic states that local Desktop and CLI sessions share settings, hooks, and skills. Desktop runs its own copy of Claude Code, so the runtime version must be recorded independently of the installed CLI version. Worktrees can also affect project configuration discovery. [S2]

Boundaries:

- Support the Code surface, not ordinary Claude chats by implication.
- Do not claim Cowork compatibility without separate research and testing.
- Do not assume agent-team features are identical across CLI and Desktop.
- Validate both normal project sessions and isolated worktrees.

### 4.3 Codex CLI — local sessions

**Assessment:** Documented hook support makes passive monitoring feasible.

Current documentation describes tool, permission, subagent, turn, interruption, and session hooks. Non-managed hooks require review and trust. Local tool coverage is substantial but incomplete: hosted tools and direct MCP App calls do not necessarily pass through the same hook path. [S3]

Proposed integration:

- Use documented local hooks as the primary observation interface.
- Detect or explain missing hook trust and disabled hooks.
- Normalize provider-specific tool names and event semantics.
- Keep transcript parsing out of the primary design: its format is explicitly not stable.

### 4.4 Codex desktop — local sessions

**Assessment:** Feasible where both orchestration and execution are local and supported hooks are enabled; exact desktop builds require validation.

The documentation distinguishes local-only Codex threads from cloud orchestration. The latter cannot be assumed to consume local command hooks. App appearance or local file access alone does not establish that a session is local-only. [S3]

Before claiming compatibility, demonstrate that a real desktop session emits the expected events and that hook trust can be completed through a supported workflow for that build.

### 4.5 Cursor desktop/editor agents

**Assessment:** Strong documented foundation for activity and subagent monitoring; attention-state coverage is less certain.

The documented event list includes sessions, tools, file edits, subagents, prompt submission, and completion. Event payloads expose conversation identity and workspace information. [S4]

Important differences:

- Hook configuration and output contracts differ from Claude and Codex.
- Some pre-operation hooks participate in permission decisions. A malformed monitoring response can affect execution; implementation must be tested carefully.
- A pre-tool callback is not evidence that the user is currently being asked for approval.
- A universal permission-wait notification equivalent to the other providers was not established in the researched desktop event list.

Initial Cursor support should prioritize observed activity, completion, and errors. Mark approval-wait detection unavailable unless a tested interface proves it.

### 4.6 Cursor CLI

**Assessment:** Feasible but explicitly version-sensitive.

Official release notes document expanded CLI hook support and Claude-hook compatibility. The current documentation distinguishes terminal and desktop hook surfaces; legacy documentation URLs redirect to newer product documentation. Do not transplant configuration from those pages into an older installed CLI without verifying the version and schema. [S5, S6]

Maintain separate terminal and desktop connector profiles. Enable only the event subset demonstrated by a diagnostic run. Older reports that CLI supported only shell hooks should not be treated as universally current, nor should current documentation be assumed to describe every installed release.

### 4.7 Remote, cloud, WSL, and container sessions

**Assessment:** Outside the initial compatibility guarantee.

- **SSH:** hooks normally execute where the agent runs. A local monitor needs an explicitly configured relay or tunnel from that environment.
- **WSL:** Windows and Linux paths, runtimes, and loopback reachability must be tested together.
- **Containers:** install the event forwarder in the execution environment and explicitly configure connectivity.
- **Claude cloud:** locally installed configuration does not automatically exist in cloud sessions. [S2]
- **Codex cloud orchestration:** ordinary local command hooks are unsupported. Some managed environments offer administrator-configured MCP hooks, which are a different integration path. [S3]
- **Cursor cloud:** documented hook support does not make a user's localhost reachable from the cloud. A remote collector and separate policy review would be needed. [S4]

“The desktop application is open” must never be used as a proxy for “its agents can reach this collector.”

## 5. Comparison with Agent Office

Agent Office is the conceptual reference, not the implementation base. Its reviewed source and documentation describe a Claude Code monitor with a pixel office, nested agents, a compact strip, local event ingestion, and session reconciliation. It also uses Claude-specific metadata and the `claude agents --json` command. The reviewed release was v0.1.1. [S8–S11]

The proposed product differs in these ways:

- **Provider scope:** three independent connector families instead of a Claude-only integration.
- **Compatibility reporting:** visible per-provider capabilities and tested versions.
- **State handling:** explicit uncertainty, stale observations, and ingestion-health indicators.
- **Platform direction:** Linux validation from the beginning, with separate macOS and Windows qualification.
- **Brand identity:** original mascot family, spatial design, palette, typography, motion, naming, and implementation.
- **Personalization:** workspace name and emblem, curated accents, and project-room styling within a consistent design system.
- **Presentation:** privacy-safe screenshots and a labelled demo using the same renderer as the real app.
- **History:** optional minimal local event history may support restart recovery; this is a proposed feature, not an inherited capability.

Its Claude-specific reconciliation approach is useful evidence that hook-only monitoring needs recovery mechanisms. It is not evidence that the same command or metadata format exists for Codex or Cursor.

### What “similar or better UI” means

Retain the useful high-level metaphor: projects become rooms, agents have visible places, and attention states are readable at a glance. Create original assets and layouts rather than reproducing the reference’s specific characters, furniture, compositions, or branding.

Improvements should be measurable: easier navigation among multiple providers, legible labels at compact sizes, stable agent locations, useful handling of crowded rooms, accessible nonvisual equivalents, privacy-safe sharing, and explicit unknown states. Visual complexity alone is not an improvement.

The reference was reviewed through its repository and website source; a direct visual inspection of its screenshots and demo belongs in the future design phase. Do not describe the earlier research as a completed visual usability audit.

## 6. Product scope

### First-release requirements

- Project overview with provider badges and active observed sessions.
- Session detail showing current/recent activity and available subagents.
- Default office-style view with an original mascot family, rooms, furniture, and state animations.
- Brand foundations: product mark, app/tray icons, typography, color tokens, motion rules, and a small asset usage guide.
- Workspace customization: name, optional local emblem, curated accent colors, and room labels.
- Light and dark appearance modes, with reduced-motion alternatives.
- Privacy-safe image export and a labelled interactive demo powered by synthetic events.
- Accessible list view containing the same task-critical information.
- Compact status window or strip, subject to desktop-shell validation.
- Explicit attention notifications only for supported events.
- Connector setup, diagnostics, last event time, and capability descriptions.
- Search and filtering by provider, project, and observed status.
- Local-only operation without an account or model API key for monitoring itself.
- Safe integration removal and configuration backup handling.

### Decided compatibility features and release priorities

These are scope decisions, not assertions of already working compatibility.

**P0 — first public release requirements**

- Three provider families in one workspace: Claude Code, Codex, and Cursor.
- Separate qualification for Claude CLI, Claude Desktop Code local sessions, Codex CLI, Codex desktop local sessions, and Cursor editor agents.
- Cursor CLI connector included in the implementation scope; label it experimental until its exact runtime and required events pass qualification. Missing optional events must not prevent supported basic activity monitoring.
- Multiple providers active in the same project room, each with a readable provider badge.
- Concurrent sessions and subagents; preserve identities across events and show only established relationships.
- Worktree-aware project grouping, multi-root workspace representation, and user-controlled grouping aliases.
- Automatic capability reporting and graceful partial support: users see which events a connector can observe.
- Separate indicators for integration setup, collector health, recent event receipt, and session state.
- Version recording, hook-trust guidance, safe configuration merge, and selective removal.
- Linux as the initial beta target; architecture and packaging prepared for macOS and Windows. Public OS claims require actual validation on that OS.
- Short local event timeline retained in memory, plus persistent visual preferences. Session history does not persist by default.

**P1 — first compatibility expansion**

- Qualified macOS and Windows packages, including their tray, notification, scaling, and window behavior.
- WSL support through a tested environment-specific forwarder and connection wizard.
- SSH and development-container support through an explicit, authenticated relay; retain the local-only default.
- Environment badges so identical projects on different hosts remain distinguishable.
- Opt-in local metadata history with retention and deletion controls.
- “Open in source” actions only where documented deep links or reliable OS integration exist; otherwise provide safe copyable session/project identifiers.
- Additional provider adapters through a documented internal connector interface. No fourth provider is promised before its own research.

**P2 — research-gated extensions**

- Cloud-agent integrations, separately scoped by provider and account policy.
- Shared team views and synchronized preferences, only after identity, privacy, and hosting requirements are agreed.
- Public theme packs or custom character imports after a safe asset format is established.
- Optional cost and token views only when providers expose dependable accounting data.

A failed qualification gate changes the advertised compatibility label or delays the relevant release. It must not be hidden by demo data, guessed state, or a misleading “connected” badge.

### Brand and customization boundaries

First-release branding has two layers: a distinctive product identity owned by this project, and user customization within that identity. Workspace names, a local emblem, curated accents, and room labels are in scope. A complete white-label product with replaceable vendor identity, customer installers, licensing, and reseller administration is not included by default; that would require a separate commercial scope decision.

### Explicit non-goals

- Sending prompts, approving tools, or cancelling agents.
- Replacing the provider's editor, terminal, or desktop application.
- Inferring hidden reasoning or displaying private reasoning traces.
- Exact percent-complete estimates.
- Uniform token/cost accounting across providers.
- Guaranteed detection of every file change or hosted tool.
- Automatic support for ordinary chat, Cowork, cloud, SSH, or containers.
- A complete compliance or audit record.
- Scraping provider interfaces or relying on undocumented private databases.

### Visual design brief

**Selected direction:** a polished 2D illustrated office with pixel-inspired characters and environmental details, paired with crisp, accessible interface text. Start with a readable top-down or shallow cutaway view rather than a full 3D world. This keeps state readable, supports small windows, and reduces rendering and asset cost.

**Personality:** friendly, capable, calm, and slightly playful. The product should feel at home on a developer’s desktop without turning status monitoring into a distracting game.

**Identity:** create an original mascot family using consistent silhouettes and proportions. Distinguish individual agents through subtle accessory and color variations. Provider affiliation appears through text badges or reviewed provider marks; it should not determine the product’s entire character design. Do not imply endorsement by Anthropic, OpenAI, or Cursor.

**Design tokens:** define semantic status colors separately from brand accents, type scales, spacing, borders, shadows, corner shapes, and animation timing. User accents must never change the meaning or contrast of a warning state. Keep key text as accessible UI elements rather than baked into tiny sprites.

**Main screen:** an office overview with a restrained navigation rail, project-room grid, provider filters, global attention count, and connection summary. Rooms keep stable positions while activity changes. The empty workspace introduces the world and the next connection step, without pretending that agents are working.

**Room detail:** one project with separate desks for sessions, visible provider badges, and an optional subagent area. Selecting a desk opens an inspector with observed tools, files, timestamps, and capabilities. The room remains visible so navigation does not lose context.

**Crowded rooms:** cap visible desks per page or zoom level, show an explicit overflow count, and offer grouping/filtering. Do not stack unreadably small characters or silently hide agents requiring attention. Unknown parentage uses a clearly labelled ungrouped area.

**Compact mode:** a miniature branded workspace with counts for observed active work, explicit attention requests, and completed turns. It must remain useful at small sizes. Pinning/always-on-top is an OS-dependent feature to validate; it is not a reason to block a normal-window fallback.

**Connections screen:** provider cards describe supported surfaces in plain language. Technical hook details appear in setup or diagnostics, not over every room. Each card distinguishes configured, awaiting a real event, recently observed, partial capability, and configuration error.

**Timeline and inspector:** an in-memory activity history with provider, session, tool, and time filters. It is a record of received observations, not a complete transcript or hidden reasoning display.

### Animation language and truthfulness

- Active turn: a subtle presence animation and an “Active turn” label; do not claim to visualize thinking.
- Running tool: a desk-screen animation and tool label driven by a real operation.
- Needs attention: a distinct character gesture plus a text/icon alert, only on supported explicit evidence.
- Turn completed: a short acknowledgement followed by a resting pose; do not continuously celebrate an old completion.
- Interrupted or tool failure: a restrained badge with the specific observed condition.
- Unknown or stale: a neutral pose and last-seen label; no fake typing or fabricated failure.
- Subagent arrival/departure: brief movement between stable assigned positions, with reduced-motion equivalents.

Ambient decoration may animate without implying agent progress. It must be easy to pause. Audio is not required for this release; standard visual and OS notifications are sufficient.

### Branding deliverables and shareability

The future design phase should produce:

1. A short naming shortlist and selection rationale; keep the current working name provisional.
2. A primary mark, wordmark treatment, app icon, monochrome tray icon, and favicon.
3. A compact brand guide covering palette, typography, voice, spacing, motion, and asset provenance.
4. Original room, desk, object, and character assets with documented usage rights.
5. Full office, room detail, compact mode, connections, empty, loading, error, and stale-state designs.
6. Consistent light/dark themes and a reduced-motion mode.
7. Synthetic demo scenarios for one provider, mixed providers, nested agents, permission attention, and partial connectivity.
8. Share-card and screenshot-export layouts that remove paths, session IDs, private labels, and timeline contents by default. Never include credentials in an export.
9. Launch screenshots and a short silent walkthrough derived from clearly labelled demo data.

A future marketing page should use the same assets and design system. Website implementation and publication are a separate task, not authorized by this plan update. Exporting an image should not automatically publish or send it anywhere.

## 7. Proposed architecture

Use a small local collector, independent provider adapters, a normalized state engine, and a presentation layer. The conceptual flow is:

`Provider hook → minimal adapter → local collector → state engine → desktop interface`

### Collector

- Bind only to loopback by default.
- Authenticate event submissions using an established library or platform facility.
- Validate host/origin behavior, payload structure, and payload size.
- Acknowledge valid events quickly; process UI updates separately.
- Bound queues, session counts, retained events, and memory use.
- Provide health diagnostics without exposing prompts or credentials.
- Keep event submission separate from configuration-management actions.

### Provider adapters

Each adapter owns configuration generation, event parsing, output contracts, capability reporting, and its tested-version record. Keep provider-specific assumptions out of the renderer.

Forwarders should capture metadata only, return promptly, and remain harmless when the monitor is closed. Provider-specific no-op behavior must be validated rather than assuming that one stdout response works everywhere.

Do not use model-invoked MCP tool calls as the normal monitoring mechanism: an agent can choose not to call them. Administrator-managed lifecycle MCP hooks are a separate possibility for future cloud integrations.

### State engine

Implement a deterministic reducer that can replay normalized events. This makes concurrency, missing events, and provider differences testable without launching paid model sessions for every unit test.

Track collector health separately from session activity. A healthy collector does not prove that a provider is connected; an event received yesterday does not prove a session is alive today.

### Desktop shell and interface

Evaluate Tauri and Electron against tray behavior, packaging, Linux window behavior, notifications, and maintenance cost before choosing. A browser-based local prototype is useful for internal validation but must not be presented as a finished native desktop application.

Use an original visual design. Avoid copied source, screenshots, pixel assets, or branding from Agent Office.

Separate scene rendering from event interpretation. The office, list view, compact view, and screenshot exporter consume the same state selectors. A theme may alter appearance but never lifecycle semantics. Keep a bounded scene model, cached assets, and a renderer-independent accessible inspector. Choose DOM/SVG or a 2D canvas renderer after profiling representative crowded scenes, not merely because the reference uses a particular library.

Store brand tokens and theme assets separately from provider adapters. A future connector should add capabilities and provider labels without requiring a redesign of the office. Demo fixtures use the same event reducer as live events while remaining in a separate data store and visibly marked as demo.

## 8. Normalized event and capability model

Proposed event fields:

- Schema version and collector receipt time.
- Provider and connector version.
- Source surface when known: CLI, desktop, or unknown.
- Execution environment identifier, when explicitly configured.
- Session/conversation identifier and optional turn identifier.
- Optional agent identifier and explicit parent identifier.
- Project/workspace identity and display name.
- Normalized event kind and original provider event name.
- Optional tool identifier, tool name, and sanitized file metadata.
- Observation quality: direct event, inferred, or reconciled.

Do not infer the source surface when the provider does not supply enough information. A shared global hook may observe CLI and desktop activity without identifying which UI launched it.

Use composite identities including provider and environment to avoid collisions. Project folders and Git worktrees should be grouped only through verified workspace relationships; two folders with the same basename are not necessarily the same project.

Each connector should report capabilities such as session lifecycle, tool start/end, subagents, explicit permission requests, failures, reconciliation, and source-surface identification. The UI should adapt to this capability set.

## 9. Status and recovery rules

Recommended display states:

- **Observed:** a session is known, but activity is not established.
- **Active turn:** an explicit turn/prompt event was observed.
- **Running tool:** one or more tool operations have started and not completed.
- **Needs attention:** an explicit supported attention event was received.
- **Turn completed:** completion was observed; the session may remain open.
- **Interrupted:** an interruption was reported.
- **Tool failed:** an individual operation failed; this need not mean the entire agent failed.
- **Session ended:** a session-end event was received.
- **Status unknown:** observation is stale or incomplete.

Rules:

1. Track concurrent tools independently. One completion cannot clear another running tool or unrelated permission request.
2. A parent finishing does not imply every background subagent has stopped.
3. Silence does not establish completion or disconnection.
4. Timeout thresholds may change the label to unknown, never manufacture success.
5. Treat receipt order cautiously; provider delivery may be concurrent or delayed.
6. Deduplicate using provider event IDs where available. Avoid broad time-based deduplication that could discard legitimate repeated events.
7. After collector restart, retained active states become unconfirmed until new evidence arrives.
8. Represent unknown parent relationships explicitly instead of guessing a hierarchy.

Reconciliation is provider-specific. Investigate documented session-list interfaces, but do not make an undocumented database or transcript format a required dependency. If reliable reconciliation is unavailable, communicate that limitation and preserve the last observed state with its timestamp.

## 10. Installation and user experience

The connection workflow should:

1. Explain the connector's supported surfaces and limitations.
2. Detect product versions using bounded read-only checks that do not install or update software.
3. Let the user select user-wide or project scope.
4. Preview the exact configuration changes and backup location.
5. Merge only the application's own entries, preserving unrelated hooks and settings.
6. Explain provider trust/reload requirements.
7. Run a collector self-test, clearly labelled as synthetic.
8. Ask the user to perform a small real operation in the provider to verify the actual integration.
9. Mark the connector verified only after genuine events arrive.

A synthetic event proves the collector and UI work; it does not prove Claude, Codex, or Cursor is configured correctly.

The overview should distinguish “configured,” “awaiting real event,” “events received,” and “configuration problem.” Demo mode must be visually separated from real sessions. Notification controls should include per-project mute and quiet hours. Reduced motion and keyboard access are required.

Removal should delete only owned hook entries. Do not restore an old whole-file backup over settings that the user has edited since installation. Refuse automatic edits when configuration is malformed or its structure cannot be safely understood.

## 11. Privacy, safety, and performance

Collect the minimum needed: identifiers, provider, timestamps, tool names, and optional file paths. Do not persist prompts, code, command arguments, tool results, user emails, or agent reasoning by default. Sanitize before transport so raw content does not enter the collector unnecessarily.

File paths and project names can still be sensitive. Provide a private-display mode and a clear retention policy. Keep credentials out of project files likely to be committed, logs, diagnostic exports, and screenshots.

Prefer an in-memory default for the first release. If persistence is introduced, store only normalized metadata, give users retention and deletion controls, and mark restored states unconfirmed.

Proposed performance targets, to be measured rather than advertised as achieved:

- Typical event-to-display latency below one second on a local machine.
- Healthy collector acknowledgment typically below 100 ms.
- Forwarder failure path bounded to roughly one second or less, subject to provider hook limits.
- Bounded resource usage under replayed bursts from dozens of sessions.
- No sustained high CPU usage from animation when minimized or hidden.

Benchmark process-launch overhead separately from collector latency. Avoid synchronous disk writes or slow network requests on the provider's execution path.

## 12. Validation plan

### Automated tests

- Adapter fixtures for each event and provider schema.
- Unknown or optional fields and unsupported events.
- Malformed payloads, oversized bodies, unauthorized requests, and hostile display strings.
- Concurrent tools, late events, duplicate delivery, parent/child overlap, and resumption.
- Collector restart, stopped collector, port conflicts, and queue saturation.
- Configuration merging, repeated installation, backups, and selective uninstall.
- Proof that sensitive input fields are omitted from forwarded and stored events.
- Proof that hook failures preserve each provider's normal permission behavior.

Use synthetic fixtures first. Capture sanitized real fixtures only with explicit consent and never retain raw prompts or credentials in the test repository.

### Real integration scenarios

For each claimed combination, record provider version, desktop runtime version where relevant, OS, shell, execution mode, and hook scope. Test:

1. New session and prompt submission.
2. File read/edit and shell tool execution.
3. Concurrent operations.
4. Subagent start, completion, and parent overlap.
5. Permission request, approval, and denial where supported.
6. Tool failure and user interruption.
7. Turn completion, session close, and resume.
8. Worktree and multiple-project separation.
9. Monitor closed, restarted, and temporarily unreachable.
10. Provider killed unexpectedly and hooks disabled.

Prioritize the user's Linux environment. Validate macOS and Windows on real supported installations before publishing compatibility claims. Test WSL independently from native Windows. CI fixture replay alone does not qualify an operating system or desktop application.

### Visual and brand acceptance checks

- Review original concept boards and select one coherent direction before producing the asset library.
- Check recognizable silhouettes, consistent visual language, and clear hierarchy at full and compact sizes.
- Test light/dark contrast, text scaling, keyboard navigation, reduced motion, and non-color status distinctions.
- Test empty, single-agent, mixed-provider, crowded, partially connected, stale, and error scenes.
- Verify that switching office/list/compact modes preserves the selected project and observed counts.
- Confirm that screenshot export strips private content and demo screenshots remain labelled.
- Measure rendering performance with a proposed stress scene of 10 projects and 50 observed agents; these are test targets, not published capacity claims.
- Ask trial users to identify the provider, session state, and attention target from the UI without explanatory coaching.
- Ask whether the app feels visually distinctive and whether they would keep it open or share a privacy-safe screenshot. Treat this as qualitative feedback, not proof of market demand.

### User trial

The user has expressed willingness to try a future build. Begin with one connector and a small project, then compare the monitor with the provider window. Record missed events, misleading labels, setup friction, and whether it reduces checking behavior. Do not collect chat contents for feedback.

## 13. Milestones and gates

### Milestone 0 — confirm requirements and research gaps

Confirm target product versions and execution modes against the P0 compatibility scope. Memory-only session history, persistent visual preferences, a branded office as the default view, and a native compact-mode target are now product decisions. Recheck documentation because the interfaces evolve. Deliver a scoped compatibility checklist and a brand brief. No implementation is implied by this plan.

### Milestone 0B — original brand and interface direction

After authorization, inspect the reference demo and screenshots, create two original visual directions, and choose a coherent identity. Design the office, room detail, compact view, connections screen, and key empty/error states. Define tokens, character silhouettes, scene density rules, and synthetic demo stories. This design track can proceed alongside the feasibility probes, but must not advertise unverified capabilities.

**Gate:** The selected direction is recognizably original, supports mixed providers, remains legible at compact sizes, and communicates uncertainty and partial compatibility. The office experience is a first-release requirement, not a late optional enhancement.

### Milestone 1 — integration feasibility probes

After authorization, create minimal temporary event receivers and provider-specific hooks. Observe real events without building the office UI. Start with Claude Code, then Codex, then Cursor desktop and CLI separately.

**Gate:** Demonstrate real session/tool/completion events and non-disruptive failure behavior for each connector. Record unsupported attention and subagent cases.

### Milestone 2 — collector and state engine

Implement normalized events, bounded ingestion, capability reporting, deterministic replay, and uncertain-state handling.

**Gate:** Automated lifecycle, concurrency, restart, and payload-handling tests pass.

### Milestone 3 — setup and diagnostics

Implement configuration preview, safe merge, backups, trust instructions, self-test, real-event verification, and removal.

**Gate:** Existing user hooks remain intact and the application can be removed without reverting unrelated settings.

### Milestone 4 — branded office and functional interface

Implement the approved visual direction: default office overview, project rooms, agent desks, mixed-provider badges, inspector, list view, filters, timestamps, diagnostics, notification preferences, and customization controls. Add a labelled demo and privacy-safe image export using the same scene/state architecture.

**Gate:** The branded office is complete enough for a user trial. Each state is understandable without relying solely on motion or color, and both office and list views show consistent real data.

### Milestone 5 — desktop polish and packaging

Finish compact mode, tray integration, OS notifications, window behavior, animation throttling, reduced motion, scaling, and Linux packaging. Prepare macOS/Windows builds for the P1 validation track. Produce the icon set, brand guide, demo screenshots, and a silent walkthrough.

**Gate:** Packaged builds pass the relevant platform checks, brand assets are complete, exports protect private data, and the compact experience is usable with documented platform fallbacks.

### Milestone 6 — user trial and compatibility release

Run the trial on the user's actual workflow. Publish a tested-version ledger, known limitations, troubleshooting guide, and removal instructions.

**Gate:** All advertised combinations have real test evidence. Untested combinations remain explicitly labelled experimental or unsupported.

Do not commit to a delivery date before Milestone 1. Connector gaps, desktop trust flows, and OS packaging are the main schedule uncertainties.

## 14. Principal risks and mitigations

- **Provider interface changes:** versioned adapter fixtures, capability probes, and conservative compatibility claims.
- **Misleading activity states:** direct evidence labels, timestamps, and unknown states.
- **Incomplete parent relationships:** flat grouping until a reliable parent identifier exists.
- **Hooks affecting agent behavior:** validated provider-specific no-op responses and bounded failure paths.
- **Configuration damage:** previewed merges, backups, idempotency, and ownership-aware removal.
- **Sensitive metadata leakage:** minimization before transport, private display, and local retention controls.
- **Desktop/cloud ambiguity:** show execution mode as unknown until established.
- **Excess resource use:** bounded buffers, event-driven rendering, and animation throttling.
- **Cross-platform packaging friction:** test target operating systems independently; do not equate successful builds with compatibility.
- **False product expectations:** position it as a branded workspace for observing agents; avoid implying cross-provider orchestration or correctness verification.
- **Brand dilution:** keep core visual identity consistent across user themes and provider badges.
- **Visual imitation:** review asset provenance and original compositions; borrow the broad office metaphor, not the reference’s distinctive artwork.
- **Beautiful but unreadable scenes:** test density, compact sizing, and accessibility alongside aesthetics.
- **Premature compatibility marketing:** publish only qualified combinations; keep planned providers/modes visibly separate from supported ones.

## 15. Open questions before implementation

1. Which exact CLI and desktop versions does the user want to monitor?
2. Are Codex desktop sessions local-only or cloud-orchestrated?
3. Does the user's Cursor CLI expose the same required events as the documented version?
4. Can Cursor provide reliable passive attention-wait events without changing permission behavior?
5. Which providers expose enough identity to reconstruct nested subagents accurately?
6. Can source surface be identified reliably, or should the UI simply say “Claude Code” / “Codex” when unknown?
7. Which documented reconciliation interfaces are available on each tested version?
8. Which name, mascot direction, and accent palette best express the intended brand?
9. Which WSL, SSH, or container environment should be prioritized in the decided P1 expansion?
10. Does the user eventually need complete white-label distribution, beyond the first-release workspace customization?
11. Which OS/window-manager limitations affect the native compact view? A normal-window fallback remains required.

## 16. Definition of done for the first usable release

- Original code and visual assets, with no Agent Office fork or copied implementation.
- Real event ingestion demonstrated for every advertised connector/surface/version.
- Accurate observed states with explicit unknown and unsupported cases.
- No automatic permission approvals or prompt changes.
- Safe setup, backup, diagnostics, and uninstall workflows.
- Privacy-preserving metadata handling and bounded resource use.
- A distinctive default office UI with original assets, consistent brand tokens, and a complete accessible list view.
- Mixed-provider project rooms, stable agent positions, and clear partial-capability indicators.
- Workspace customization, light/dark appearance, compact mode, reduced motion, and private display.
- Labelled synthetic demo, privacy-safe screenshot export, app/tray icons, and a compact brand guide.
- Packaged and tested on the user's primary OS.
- Written compatibility ledger, troubleshooting guide, and known limitations.
- A successful user trial with at least one actual session from each advertised provider.

## 17. Source register

All sources below were consulted during the research discussion on December 24, 2026. These are living documents; implementation must revalidate their current contents. Official pages sometimes redirect to newer documentation surfaces, so record the resolved URL and installed product version during qualification.

- **S1 — Claude Code hooks:** https://code.claude.com/docs/en/hooks
- **S2 — Claude Desktop, shared configuration and execution modes:** https://code.claude.com/docs/en/desktop
- **S3 — Codex hooks, trust, local/cloud boundaries, and tool coverage:** https://learn.chatgpt.com/docs/hooks
- **S4 — Cursor desktop/agent hooks:** https://cursor.com/docs/agent/hooks — resolved during research to https://docs.grok.com/build/agents-window/hooks
- **S5 — Cursor 2.4 release notes, CLI hook expansion:** https://cursor.com/changelog/2-4
- **S6 — Terminal hook documentation linked from the current Cursor hook page:** https://docs.grok.com/build/features/hooks — use only after confirming applicability to the installed terminal product/version
- **S7 — Codex App Server, optional future managed-session integration:** https://developers.openai.com/codex/app-server — resolved during research to https://learn.chatgpt.com/docs/app-server
- **S8 — Agent Office project documentation:** https://github.com/hasnaat-iftikhar/agent-office/blob/main/README.md
- **S9 — Agent Office local receiver:** https://github.com/hasnaat-iftikhar/agent-office/blob/main/src-tauri/src/server.rs
- **S10 — Agent Office session reconciliation:** https://github.com/hasnaat-iftikhar/agent-office/blob/main/src-tauri/src/roster.rs
- **S11 — Agent Office reviewed release:** https://github.com/hasnaat-iftikhar/agent-office/releases/tag/v0.1.1

The live Agent Office site could not be loaded through the research browser; the project comparison used repository documentation, website source, tests, backend source, and release notes. No application runtime benchmark or security certification is implied.

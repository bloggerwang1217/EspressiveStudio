# Espressivo Studio Core Fork Specification

## 1. Product Definition

Espressivo Studio is a standalone local desktop application for AI-assisted score editing and arranging.

It is not a VS Code extension, not a chat app, and not a wrapper around Claude Code or Codex. It is an Espressivo-owned desktop product built on the Code OSS / VSCodium substrate. The inherited IDE is implementation material, not the product authority.

The product preserves a VS Code-compatible plugin host so users can install and use official agent plugins such as Claude Code and Codex with their own subscriptions. That plugin host is subordinate infrastructure. Espressivo owns the universe: the music workspace, score preview, runtime lifecycle, arranging rules, validation, review flow, import/export pipeline, and default user experience.

## 2. Core Thesis

Cursor is a code-first VS Code fork with native AI workflow.

Espressivo Studio is a score-first symbolic-music application with a compatible Code OSS plugin substrate.

The center of the app must be the score preview, not a text editor. The text editor, explorer, terminal, and source files remain available because plugins need workspace semantics, but they are subordinate surfaces behind Espressivo's arrangement workflow.

## 2.1 Core Ownership Principle

Espressivo core functionality must be implemented as first-party product code in the fork, not as a normal VS Code extension.

Core means:

- score-first startup and routing
- Score Preview editor/view model
- runtime lifecycle management
- project model and project launcher
- import/export workflows
- validation/render status
- changed-measure review
- advanced-mode policy
- agent/plugin setup UX
- bundled runtime templates and arranging instructions

These belong in the product workbench/runtime layer, for example as source-tree contributions and patch-queue changes under the fork. They must not depend on the extension host being available as their primary execution environment.

The extension host remains because plugin compatibility is a product requirement. It is not the architectural center. If inherited Code OSS behavior conflicts with the score-first product model, Espressivo changes or removes that behavior while preserving the minimum APIs and services needed for plugins to function.

## 2.2 Relationship To README.md

This specification preserves the README mission:

```text
AI Native Symbolic Music Arrangement Workspace
```

Espressivo Studio is still an Arrangement IDE where users express musical intent in natural language, an AI agent operates the local score workspace, and the score behaves as agent-editable symbolic source.

This specification intentionally revises the README's original `Agent Adapter Layer` strategy for v1 without surrendering product ownership. The README describes an Espressivo UI that talks to headless agent subprocesses through an internal adapter. This spec uses official Claude Code and Codex plugins as the first v1 agent path, because preserving the plugin host avoids building a proprietary agent wrapper immediately.

The revised strategy is:

```text
Espressivo owns the music workspace, score preview, runtime, validation, and export pipeline.
Claude Code / Codex plugins own their own agent UI, subscription relationship, and model execution.
The plugin host serves Espressivo; Espressivo does not become a plugin.
```

This avoids building a proprietary agent wrapper or asking users to manage raw API keys, while still satisfying the README's core requirement: an AI agent can read, modify, validate, render, and export symbolic score projects.

## 3. Non-Goals

- Do not build a Chainlit app.
- Do not build a web SaaS.
- Do not build a normal VS Code extension as the product.
- Do not implement score preview, runtime lifecycle, project model, or startup ownership as a normal extension-host feature.
- Do not implement a proprietary agent chat surface for v1.
- Do not require users to understand CLI usage.
- Do not require users to provide raw API keys as the main product path.
- Do not expose internal score source formats as the primary user experience.
- Do not preserve code-editor UX merely because Code OSS defaults to it.
- Do not remove plugin-host APIs or workspace services that Claude Code, Codex, or future plugins require.

## 4. Target User Experience

The user downloads and opens `Espressivo Studio.app`.

The first visible experience is:

```text
Score Preview / Arrangement Workspace
Agent Panel from official Claude Code or Codex plugin
Import / Export / Validation / Render status
```

The user should not feel like they opened a programming editor.

They should experience:

```text
Open score
Ask an AI agent to arrange or edit it
Review changed measures in notation
Refine with natural language
Export MuseScore or MusicXML
```

## 5. High-Level Architecture

```text
Espressivo Studio.app
├── Espressivo core product layer
│   ├── score-first startup route
│   ├── project launcher and project model
│   ├── Score Preview editor/view
│   ├── validation/render/review workbench UI
│   ├── import/export workflows
│   ├── runtime lifecycle management
│   ├── dependency status
│   ├── advanced-mode policy
│   └── plugin setup UX
│
├── Code OSS / VSCodium substrate
│   ├── Electron shell
│   ├── Monaco/editor services retained as services
│   ├── workbench service graph reused and patched
│   ├── plugin/extension host retained
│   ├── terminal/filesystem/search retained as capabilities
│   └── inherited coding UI removed, hidden, or moved behind advanced mode
│
├── Espressivo runtime package
│   ├── scripts/
│   ├── preview runtime
│   ├── render pipeline
│   ├── active score state
│   ├── history snapshots
│   ├── conversion/export pipeline
│   └── arranging skills and instructions
│
└── User-installed official agent plugins
    ├── Claude Code
    └── Codex
```

The architecture is intentionally asymmetric. Espressivo core owns startup, layout, score state, runtime state, and workflow state. The Code OSS substrate supplies mature desktop, editor-service, filesystem, terminal, search, task, and plugin-host machinery. Upstream assumptions are accepted only when they serve Espressivo's workflow.

## 6. Repository Strategy

Use three logical repositories or packages.

```text
espressivo-vscodium/
  Product fork and distribution build.
  Owns branding, app id, build scripts, product metadata, release artifacts, and Espressivo core source/patch integration.

espressivo-vscode-patches/
  Workbench patches against the VSCodium/Code OSS source tree.
  Owns score-first startup, layout defaults, workbench replacement, advanced-mode gating, and plugin-host compatibility changes.

espressivo-runtime/
  Current Espressivo repository.
  Owns scripts, preview runtime, skills, AGENTS.md, project templates, tests.
```

If maintaining three repos is too heavy initially, keep `espressivo-runtime` separate and keep VSCodium patches inside the fork as a documented patch queue.

## 7. Product Build Requirements

The fork must produce a branded standalone application:

- App name: `Espressivo Studio`
- Bundle id: `app.espressivo.studio`
- User data dir: isolated from VSCodium and VS Code
- Product icon: Espressivo-specific
- Default theme: quiet score-editing UI, not coding-focused
- Default workspace: Espressivo project workspace
- Espressivo core workbench contribution compiled into the fork
- Plugin host preserved for user-installed agent plugins
- Built-in runtime package: `espressivo-runtime`

The app should not require the user to install VSCodium separately.

An optional compatibility extension named `espressivo.studio` may exist only as a bridge for plugin-facing commands or extension API boundaries. It must not own the product startup path, Score Preview lifecycle, project model, runtime lifecycle, or default workbench UI.

## 8. Workbench Model

### 8.1 Preserve As Plugin Substrate

Keep these capabilities intact:

- Plugin/extension host
- Workspace and filesystem APIs
- Text editor services
- Diff editor services
- Search
- Terminal
- Task execution
- File watching
- Command palette
- Settings
- Keybindings
- Webview/custom editor APIs

These are required for compatibility with official agent plugins and future Espressivo plugins.

### 8.2 Replace Code-First Defaults

Replace the visible default experience:

- The center editor area opens `Espressivo Score Preview`.
- Explorer is hidden by default.
- Terminal is hidden by default.
- Source files are not opened automatically.
- The welcome page is replaced with Espressivo project onboarding.
- The activity bar is simplified.
- Coding-specific menus are reduced or moved to advanced mode.
- File-first workflows do not appear unless the user enters advanced mode or a plugin explicitly opens them.

### 8.3 Do Not Break The Plugin Substrate

Do not delete editor services, diff services, terminal services, filesystem services, search services, task execution, file watching, command routing, or extension-host APIs that plugins depend on.

Inherited UI can be removed, hidden, or moved behind advanced mode. The underlying plugin substrate must still let agent plugins open, edit, diff, and patch files normally.

## 9. Central Editor Replacement

The central area should be implemented as an Espressivo-owned workbench editor/view, not as a normal user extension contribution. It may reuse webview-like sandboxing, iframe isolation, or custom editor APIs internally if that is the least risky way to render the React preview, but ownership stays in the core product layer.

```text
ScorePreviewEditor
├── score pages
├── render status
├── validation status
├── active score path
├── changed measure highlighting
├── scroll preservation
├── focus measure command
├── undo / redo
├── import / export entry points
└── review state
```

The existing `preview-app/src/main.tsx` is the starting point. Its behavior should be moved into the Espressivo core workbench surface. A compatibility shim may expose commands to plugins, but the core preview surface must not depend on the extension host being activated.

## 10. Runtime Integration

The existing preview runtime is promoted from a dev server to an app-managed local service.

### 10.1 Current Runtime Capabilities To Preserve

- Watches active score file.
- Renders changed score to SVG pages.
- Emits runtime events over SSE.
- Tracks changed measures.
- Maps changed measures to rendered SVG measure ids.
- Preserves scroll position across rerenders.
- Supports undo/redo through persistent file snapshots.
- Switches active score input.
- Serves rendered page assets.

### 10.2 App Lifecycle

On app startup:

```text
1. Load last Espressivo project, or show project launcher.
2. Ensure project has required files and instructions.
3. Start Espressivo runtime process.
4. Read active score state.
5. Render active score if needed.
6. Open ScorePreviewEditor in center editor area.
7. Connect score preview to runtime events.
8. Check availability of official agent plugins.
```

### 10.3 Runtime Process

The runtime can initially remain Node-based:

```text
preview-app/server/preview-server.ts
```

The app-managed version should:

- Bind to localhost only.
- Pick an available port.
- Write runtime state to project-local state.
- Restart on failure.
- Surface errors in the ScorePreviewEditor.
- Avoid requiring users to launch terminal commands.

## 11. Project Model

An Espressivo project is a local folder:

```text
project/
├── AGENTS.md
├── MEMORY.md
├── source/
│   └── source.musicxml
├── work/
│   ├── score.krn
│   ├── active-score.json
│   ├── arrangement-state.json
│   ├── history/
│   └── derived scores
├── render/
│   ├── score.svg
│   ├── score.pages.json
│   └── score_001.svg
├── output/
│   ├── exported.musicxml
│   └── exported.mscz
└── .espressivo/
    ├── project.json
    ├── runtime.json
    └── settings.json
```

The current repo uses `work` as a symlink to the active project. In the product, prefer project-local paths. A compatibility mode may keep the symlink model during migration.

## 12. Agent Plugin Strategy

Espressivo does not implement the primary agent in v1.

Users use official Claude Code or Codex plugins inside Espressivo Studio.

Espressivo must provide:

- A compatible VS Code-style plugin host.
- Project files and instructions the agent can read.
- `AGENTS.md` and skills in each project.
- Commands and scripts the agent can run.
- A live score preview that reacts to file edits.
- A setup panel that explains which official agent plugins are installed or missing.
- Product-level commands that plugins can invoke without owning the product UI.

Espressivo must not:

- Proxy agent requests.
- Rebrand official agents as Espressivo agents.
- Require API key setup as the main path.
- Build a separate chat layer that competes with Claude Code or Codex.
- Let plugin limitations force core score workflow into a normal extension architecture.

## 13. Espressivo Core Workbench Subsystem

The fork should include Espressivo as first-party product code. The core subsystem owns:

```text
src/vs/workbench/contrib/espressivo/
src/vs/platform/espressivo/
resources/app/espressivo-runtime/
```

Responsibilities:

- Register and open `ScorePreviewEditor`.
- Start and stop the runtime service.
- Manage project creation/opening.
- Run import/export commands.
- Ensure required project instructions exist.
- Show validation/render errors.
- Provide commands for active score switching.
- Provide commands for focus measure.
- Expose review/undo/redo UI.
- Detect official agent plugins.
- Open agent panels where possible through normal commands.
- Preserve plugin-host compatibility while replacing inherited code-first workbench behavior.

If upstream APIs make a thin extension unavoidable for command discovery, call it `espressivo.studio` and keep it deliberately small:

- Command bridge into core services.
- Plugin-facing API surface.
- No ownership of startup.
- No ownership of preview lifecycle.
- No ownership of runtime lifecycle.
- No ownership of project state.
- No product UI except plugin-facing affordances.

Do not place the first-party product implementation under `extensions/espressivo-studio/` except for this thin shim. Core code belongs in the fork's workbench/platform source or in a patch queue that injects those source-tree contributions.

## 14. Workbench Commands

Minimum command set:

```text
Espressivo: New Project
Espressivo: Open Project
Espressivo: Import MuseScore
Espressivo: Import MusicXML
Espressivo: Open Score Preview
Espressivo: Render Active Score
Espressivo: Validate Active Score
Espressivo: Focus Measure
Espressivo: Undo Score Edit
Espressivo: Redo Score Edit
Espressivo: Export MusicXML
Espressivo: Export MuseScore
Espressivo: Show Agent Setup
Espressivo: Open Advanced File View
Espressivo: Open Source Score
```

## 15. Startup UX

### First Launch

```text
Espressivo Studio
├── Open existing project
├── Import MuseScore / MusicXML
├── Start from template
└── Agent setup status
```

### Existing Project Launch

```text
1. Open last project.
2. Start runtime.
3. Open score preview.
4. Restore scroll/page state.
5. Show active score and render status.
6. Keep agent plugin panel available.
```

## 16. Agent Setup UX

The agent setup panel should be factual and minimal:

```text
Claude Code: Installed / Not installed / Sign-in needed
Codex: Installed / Not installed / Sign-in needed
```

Actions:

- Install from supported plugin source.
- Open plugin page.
- Open agent panel.
- Re-check installation.

Do not make Espressivo responsible for the user's Claude or OpenAI subscription.

## 17. Score Preview UX

Score preview is the primary surface.

Required:

- Multi-page SVG display.
- Stable scroll preservation on rerender.
- Changed-measure highlight.
- Render status indicator.
- Validation error panel.
- Active score path hidden behind friendly label by default.
- Undo/redo controls.
- Export controls.
- Measure focus.
- Page loading state.

Optional later:

- Before/after visual diff.
- Version timeline.
- Measure comments.
- Playback.
- Part extraction view.
- Side-by-side source and derived score.

## 18. Advanced Mode

Advanced mode exposes the underlying IDE features:

- Explorer
- Source files
- Terminal
- Output logs
- Developer tools
- Raw score source editor
- Generated files

This mode is for debugging, power users, and agent troubleshooting.

Default users should not need it.

## 19. Runtime Tooling To Bundle

Bundle or detect:

- Verovio
- MuseScore CLI
- Humdrum tools required by current scripts
- Node runtime if not already provided by the app
- Python runtime if Python scripts remain external

For v1, detection is acceptable if bundling is too slow. The app must show a friendly dependency status panel instead of terminal errors.

## 20. Import Workflow

```text
User imports .mscz/.mscx/.musicxml
→ Espressivo creates project folder
→ MuseScore source converts to MusicXML if needed
→ MusicXML converts to editable score
→ structure check runs
→ score renders
→ ScorePreviewEditor opens
→ user is asked to review conversion
```

The workflow maps to existing scripts:

```text
scripts/musescore-to-musicxml
scripts/build-score-kern
scripts/check-kern-structure
scripts/render-score
```

## 21. Edit Workflow

```text
User asks Claude Code or Codex to edit arrangement
→ official agent plugin reads AGENTS.md and skills
→ agent edits active score files
→ runtime detects file change
→ runtime records history snapshot
→ runtime renders SVG pages
→ ScorePreviewEditor highlights changed measures
→ user reviews score
→ user refines, accepts, undoes, or exports
```

Espressivo's responsibility is to keep the edit loop visible, reversible, and renderable.

## 22. Export Workflow

```text
User chooses export
→ app asks for missing delivery metadata
→ active score is validated
→ MusicXML and/or MuseScore is generated
→ metadata/layout normalization runs
→ exported files are shown in output panel
```

Existing scripts:

```text
scripts/deliver-score
scripts/export-musicxml
scripts/kern-to-musescore
scripts/apply-musicxml-metadata
scripts/apply-musescore-metadata
scripts/normalize-musicxml-score-layout
```

## 23. Files The Agent Sees

Each project must include instructions that make the official agent plugin behave as an arranging assistant:

```text
AGENTS.md
.agents/skills/*
MEMORY.md
work/arrangement-state.json
work/active-score.json
```

The app should generate or update these files from bundled templates.

## 24. Marketplace And Plugin Source

Espressivo Studio should not depend on Microsoft VS Code branding or marketplace assumptions.

For official agent plugins:

- Support whatever plugin source is legally and technically available for VSCodium.
- Allow local `.vsix` install.
- Provide documented install steps.
- Do not bundle third-party proprietary plugins without explicit permission.

This is not a blocker for the product architecture because plugin compatibility is substrate-level infrastructure, not the product core.

## 25. Minimum Viable Product

MVP is successful when this works:

```text
1. Launch Espressivo Studio.app.
2. Open or create an Espressivo project.
3. Central area shows score preview, not a text editor.
4. Runtime starts automatically.
5. User installs or opens Claude Code / Codex official plugin.
6. Agent edits active score according to AGENTS.md.
7. Preview automatically rerenders.
8. Changed measures highlight.
9. Undo/redo works.
10. Export to MuseScore works.
```

## 26. Implementation Phases

### Phase 1: Fork And Product Shell

- Fork VSCodium build.
- Rename product to Espressivo Studio.
- Change icon, app id, user data dir.
- Build macOS app.
- Add Espressivo core workbench contribution or patch-queue source hook.
- Preserve plugin host and VS Code-compatible plugin install path.
- Auto-open Espressivo Score Preview on startup.

### Phase 2: Runtime Embedding

- Bundle current runtime files.
- Start preview runtime from Espressivo core services.
- Connect score preview webview to runtime events.
- Implement app-managed runtime restart.
- Surface validation/render errors inside workbench.

### Phase 3: Score-First Workbench

- Hide Explorer by default.
- Hide terminal by default.
- Replace welcome screen with Espressivo project launcher.
- Pin ScorePreviewEditor in center area.
- Add advanced mode for source view.
- Add import/export buttons.

### Phase 4: Agent Compatibility

- Detect Claude Code and Codex plugins.
- Provide setup panel.
- Ensure project instructions are present.
- Ensure agent edits trigger runtime preview refresh.
- Add commands to open official agent panels.

### Phase 5: Packaging And User Testing

- Package app.
- Test import/edit/render/export loop.
- Test a full arrangement project.
- Document agent setup.
- Document dependency setup.
- Add crash/error reporting option if desired.

## 27. Technical Risks

- Official agent plugins may depend on APIs or assumptions that differ across forks.
- Plugin distribution may require local `.vsix` workflows.
- Deep workbench patches may increase rebase cost.
- Runtime process management must be robust.
- Bundling MuseScore/Verovio/Humdrum tools may create packaging complexity.
- If the inherited IDE is removed too aggressively, plugin UX may degrade.
- If Espressivo core is implemented as a normal extension, the product will inherit Code OSS's logic instead of replacing it.

Mitigation:

- Preserve plugin-facing editor, diff, terminal, search, task, filesystem, and command services.
- Replace inherited UI deliberately while keeping the services plugins need.
- Keep patches documented, but do not avoid necessary core changes merely to reduce rebase cost.
- Keep Espressivo runtime modular and testable.

## 28. Design Rule

Whenever there is a conflict between Espressivo's score-first universe and inherited Code OSS product assumptions, Espressivo wins at the product, workbench, startup, and workflow layers.

Whenever there is a conflict between removing inherited IDE behavior and keeping plugins working, preserve the underlying plugin-facing capability and move it behind advanced mode or a service boundary.

The product is score-first, not merely an IDE with hidden panels.

The technical substrate remains Code OSS / VSCodium, but substrate logic is subordinate to Espressivo product logic.

## 29. Final Architecture Statement

Espressivo Studio is an Espressivo-owned desktop product built from a Code OSS / VSCodium fork. It replaces the inherited code-first workbench with a score-first arrangement workspace, owns runtime and project lifecycle in core product code, and preserves the plugin host so official Claude Code, Codex, and future plugins can operate on a local symbolic-music workspace.

The app does not own the agent subscription relationship. It owns the music workflow.

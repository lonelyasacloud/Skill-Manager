# Skill Manager

Local-first dashboard and CLI for discovering, organizing, reviewing, and managing Codex Skills.

```bash
node packages/cli/src/index.js init
node packages/cli/src/index.js list
node packages/cli/src/index.js recommend
node packages/cli/src/index.js doctor
```

Start the local dashboard:

```bash
npm run web
```

Then open `http://localhost:4317`. The dashboard provides:

- Discovery across project, user-installed, Codex system, and plugin Skills.
- Search plus category, status, source, and review filters. Use **清除筛选** to return to the full list.
- GitHub repository installation for compatible Skill repositories.
- Project recommendations, descriptions, and raw `SKILL.md` inspection.
- A static-rule **需确认** prompt for Skills that mention network access, recursive deletion, or script execution. This is a review cue—not a security verdict—and can be explicitly marked as confirmed by the project user.
- Enable/disable controls for project and user Skills. Disabling moves the direct Skill directory into the project-local `.skill-manager/disabled/` isolation area; restoring moves it back. System and plugin Skills remain runtime-provided and cannot be disabled or deleted here.

The dashboard is served locally by `npm run web`; it needs no build step or external runtime dependency. Leave that command running while using the page. After pulling an update that changes `packages/web/server.js`, stop the old process and start it again so the API and static resources reload together.

Project state is stored as `.codex/skills.yaml` when writable; this workspace falls back to `.skill-manager/skills.yaml` because `.codex` is read-only. Runtime state, logs, and isolated Skills are under `.skill-manager/` and are ignored by Git. Override the location with `SKILL_MANAGER_CONFIG_DIR`. Skills installed from GitHub are stored in `~/.skill-manager/skills` (override with `SKILL_MANAGER_HOME`). The implementation uses Node built-ins only and never executes scripts found in a Skill.

The scanner also reads project Skills from `.agents/skills` and native Codex Skills from `~/.codex/skills` and `~/.codex/plugins/cache`, recognizing directories containing `SKILL.md`.

# Skill Manager

Local-first CLI for managing Codex Skills.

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

Then open `http://localhost:4317`. The dashboard shows discovered Skills, project recommendations, and enable/disable controls.

Project state is stored as `.codex/skills.yaml` when writable; this workspace falls back to `.skill-manager/skills.yaml` because `.codex` is read-only. Override the location with `SKILL_MANAGER_CONFIG_DIR`. Skills are installed in `~/.skill-manager/skills` (override with `SKILL_MANAGER_HOME`). The implementation uses Node built-ins only and never executes scripts found in a Skill.

The scanner also reads project Skills from `.agents/skills` and native Codex Skills from `~/.codex/skills` and `~/.codex/plugins/cache`, recognizing directories containing `SKILL.md`.

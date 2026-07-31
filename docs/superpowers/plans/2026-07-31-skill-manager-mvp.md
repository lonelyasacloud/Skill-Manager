# Skill Manager MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local-first TypeScript/Node.js CLI that discovers, installs, inspects, enables, disables, recommends, and diagnoses Codex Skills.

**Architecture:** A reusable local core package owns discovery, metadata, configuration, installation, recommendation, and diagnostics. A thin CLI package exposes commands through stable core interfaces; API and registry adapters remain extension points but are not implemented in the MVP.

**Tech Stack:** TypeScript, Node.js 20+, pnpm workspaces, Commander, Zod, yaml, Vitest, tsx.

## Global Constraints

- Core logic runs locally and only Git installation requires network access.
- Do not execute scripts found inside Skills automatically.
- Recommendations are deterministic, explainable, and advisory; never auto-enable a Skill.
- Project state is stored in `.codex/skills.yaml`.
- Installed Skill content is kept outside the project manifest in a user-level store.
- Every filesystem mutation must have actionable errors and preserve existing configuration.

---

### Task 1: Bootstrap the TypeScript workspace

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `packages/core/package.json`
- Create: `packages/core/tsconfig.json`
- Create: `packages/cli/package.json`
- Create: `packages/cli/tsconfig.json`
- Create: `packages/cli/src/index.ts`
- Create: `vitest.config.ts`
- Create: `.gitignore`

**Interfaces:**
- Produces package names `@skill-manager/core` and `skill-manager`.
- Produces a CLI entry that prints help and exits successfully.

- [ ] **Step 1: Write the workspace smoke test**

Create `packages/cli/test/smoke.test.ts` asserting that invoking the command with `--help` exits with code 0 and includes `skill-manager`.

- [ ] **Step 2: Run the smoke test to verify the empty workspace fails**

Run: `pnpm vitest run packages/cli/test/smoke.test.ts`
Expected: FAIL because the CLI package and test runner do not yet exist.

- [ ] **Step 3: Add workspace configuration and minimal CLI**

Configure TypeScript project references, Vitest, and Commander. The entry point must define the command name, version, and help output without implementing business commands.

- [ ] **Step 4: Run the smoke test**

Run: `pnpm vitest run packages/cli/test/smoke.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

Run: `git add package.json pnpm-workspace.yaml tsconfig.base.json packages vitest.config.ts .gitignore && git commit -m "chore: bootstrap skill manager workspace"`

### Task 2: Implement Skill metadata and project manifest models

**Files:**
- Create: `packages/core/src/manifest/types.ts`
- Create: `packages/core/src/manifest/schema.ts`
- Create: `packages/core/src/manifest/parser.ts`
- Create: `packages/core/src/manifest/project-config.ts`
- Create: `packages/core/src/index.ts`
- Create: `packages/core/test/manifest.test.ts`

**Interfaces:**
- `SkillManifest`: `{ name: string; version: string; description?: string; detect?: { files?: string[]; dependencies?: string[] }; useWhen?: string[] }`.
- `ProjectConfig`: `{ version: 1; skills: { enabled: SkillReference[]; disabled: string[] } }`.
- `parseSkillManifest(filePath: string): Promise<SkillManifest>`.
- `readProjectConfig(projectPath: string): Promise<ProjectConfig>`.
- `writeProjectConfig(projectPath: string, config: ProjectConfig): Promise<void>`.

- [ ] **Step 1: Write failing tests for valid and invalid YAML**

Cover required `name` and `version`, optional detection fields, malformed YAML, missing config behavior, and round-trip preservation of enabled and disabled entries.

- [ ] **Step 2: Run focused tests**

Run: `pnpm vitest run packages/core/test/manifest.test.ts`
Expected: FAIL because parser and config functions are not defined.

- [ ] **Step 3: Implement Zod schemas and YAML parsing**

Use `yaml` to parse documents and Zod to validate them. Convert `use_when` to the TypeScript `useWhen` field at the boundary. Missing `.codex/skills.yaml` must return an empty version 1 config.

- [ ] **Step 4: Run focused and workspace tests**

Run: `pnpm vitest run packages/core/test/manifest.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

Run: `git add packages/core && git commit -m "feat: add skill and project manifest models"`

### Task 3: Add local Skill discovery and installation storage

**Files:**
- Create: `packages/core/src/discovery/types.ts`
- Create: `packages/core/src/discovery/local-source.ts`
- Create: `packages/core/src/installer/store.ts`
- Create: `packages/core/src/installer/git-source.ts`
- Create: `packages/core/test/discovery.test.ts`
- Create: `packages/core/test/installer.test.ts`

**Interfaces:**
- `SkillSummary`: `{ manifest: SkillManifest; path: string; source: SourceInfo }`.
- `LocalDirectorySource.list(): Promise<SkillSummary[]>`.
- `GitSource.install(url: string, ref?: string): Promise<InstalledSkill>`.
- `SkillStore.resolveRoot(): string` and `SkillStore.installDirectory(name: string): string`.

- [ ] **Step 1: Write failing tests for local discovery**

Use temporary fixtures containing valid, invalid, and duplicate Skill directories. Assert valid manifests are returned and invalid entries produce diagnostics instead of crashing the entire scan.

- [ ] **Step 2: Write failing tests for Git installation command construction**

Mock the process runner and assert installation uses an explicit destination and optional ref, never runs package or Skill scripts, and returns source metadata.

- [ ] **Step 3: Run focused tests**

Run: `pnpm vitest run packages/core/test/discovery.test.ts packages/core/test/installer.test.ts`
Expected: FAIL because discovery and installer modules are absent.

- [ ] **Step 4: Implement local source and store**

Scan configured local Skill roots for directories containing `skill.yaml`. Store installed Git content beneath the platform-appropriate user data directory, with a deterministic name-based path and no overwrite without confirmation.

- [ ] **Step 5: Implement Git source**

Use `git clone --depth 1` for a tag or branch and `git clone` followed by checkout for a pinned commit. Validate the manifest after checkout and remove only the newly created failed destination.

- [ ] **Step 6: Run focused tests**

Run: `pnpm vitest run packages/core/test/discovery.test.ts packages/core/test/installer.test.ts`
Expected: PASS.

- [ ] **Step 7: Commit**

Run: `git add packages/core && git commit -m "feat: discover and install local skills"`

### Task 4: Implement deterministic recommendations

**Files:**
- Create: `packages/core/src/recommender/project-scanner.ts`
- Create: `packages/core/src/recommender/rules.ts`
- Create: `packages/core/src/recommender/recommend.ts`
- Create: `packages/core/test/recommender.test.ts`

**Interfaces:**
- `ProjectSnapshot`: `{ files: string[]; dependencies: string[]; config: ProjectConfig }`.
- `Recommendation`: `{ skill: SkillSummary; score: number; reasons: string[] }`.
- `recommendSkills(snapshot: ProjectSnapshot, skills: SkillSummary[], taskText?: string): Recommendation[]`.

- [ ] **Step 1: Write failing scoring tests**

Assert file matches add 2, dependency matches add 3, task keyword matches add 3, enabled Skills are excluded, and results are sorted by descending score then name.

- [ ] **Step 2: Run the focused test**

Run: `pnpm vitest run packages/core/test/recommender.test.ts`
Expected: FAIL because recommendation modules are absent.

- [ ] **Step 3: Implement project scanning and scoring**

Read only project metadata needed for the MVP, including `package.json` dependencies and relative file paths. Match glob patterns using a small deterministic matcher and emit one human-readable reason per matched rule.

- [ ] **Step 4: Run focused and full tests**

Run: `pnpm vitest run packages/core/test/recommender.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

Run: `git add packages/core && git commit -m "feat: add explainable skill recommendations"`

### Task 5: Implement diagnostics and CLI commands

**Files:**
- Create: `packages/core/src/doctor/doctor.ts`
- Create: `packages/core/test/doctor.test.ts`
- Modify: `packages/cli/src/index.ts`
- Create: `packages/cli/src/commands/init.ts`
- Create: `packages/cli/src/commands/list.ts`
- Create: `packages/cli/src/commands/inspect.ts`
- Create: `packages/cli/src/commands/install.ts`
- Create: `packages/cli/src/commands/enable.ts`
- Create: `packages/cli/src/commands/disable.ts`
- Create: `packages/cli/src/commands/recommend.ts`
- Create: `packages/cli/src/commands/doctor.ts`
- Create: `packages/cli/test/commands.test.ts`

**Interfaces:**
- `runDoctor(projectPath: string, skills: SkillSummary[]): Diagnostic[]`.
- Commands call core functions from Tasks 2–4 and return non-zero only for operational errors or failed diagnostics explicitly requested with strict mode.

- [ ] **Step 1: Write failing diagnostic and command tests**

Cover `init`, `list`, `inspect`, `enable`, `disable`, `recommend`, and `doctor`. Assert invalid names, missing manifests, and failed Git sources produce concise actionable messages.

- [ ] **Step 2: Run focused tests**

Run: `pnpm vitest run packages/core/test/doctor.test.ts packages/cli/test/commands.test.ts`
Expected: FAIL because commands and diagnostics are incomplete.

- [ ] **Step 3: Implement diagnostics**

Report malformed project config, enabled Skills missing from the store, duplicate names, invalid metadata, and source/ref inconsistencies. Return structured diagnostics with severity, code, message, and optional path.

- [ ] **Step 4: Implement the CLI command handlers**

Keep handlers thin: parse arguments, call core services, format output, and map expected errors to user-facing messages. `recommend` must not modify files. `install` must show source and destination before proceeding.

- [ ] **Step 5: Run command tests**

Run: `pnpm vitest run packages/core/test/doctor.test.ts packages/cli/test/commands.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

Run: `git add packages/core packages/cli && git commit -m "feat: add skill manager CLI commands"`

### Task 6: Add schemas, fixtures, documentation, and final verification

**Files:**
- Create: `schemas/skill.schema.json`
- Create: `schemas/project-config.schema.json`
- Create: `examples/sample-skill/skill.yaml`
- Create: `examples/sample-project/package.json`
- Create: `README.md`
- Create: `packages/cli/test/e2e.test.ts`

**Interfaces:**
- JSON schemas document the same fields validated by the core package.
- README documents installation, local Skill roots, all MVP commands, configuration, and safety behavior.

- [ ] **Step 1: Write the end-to-end workflow test**

Exercise `init`, local discovery, `install` using a local Git fixture, `enable`, `recommend`, `disable`, and `doctor` in a temporary project.

- [ ] **Step 2: Run the end-to-end test to identify integration gaps**

Run: `pnpm vitest run packages/cli/test/e2e.test.ts`
Expected: FAIL only for missing documentation fixtures or integration behavior not yet wired.

- [ ] **Step 3: Add schemas and examples**

Keep JSON schema property names aligned with YAML names at the file boundary and include one minimal valid example Skill.

- [ ] **Step 4: Write README usage documentation**

Document exact commands, the project manifest format, where local Skills are found, how Git refs are handled, and the fact that Skill scripts are not executed automatically.

- [ ] **Step 5: Run the complete verification suite**

Run: `pnpm test && pnpm typecheck && pnpm build`
Expected: all tests pass, TypeScript emits no errors, and both packages build successfully.

- [ ] **Step 6: Inspect the final diff and commit**

Run: `git diff --check && git status --short && git add . && git commit -m "docs: complete skill manager MVP foundation"`


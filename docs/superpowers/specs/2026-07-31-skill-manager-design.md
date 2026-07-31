# Skill Manager MVP Design

## 1. Goal

Build a local-first CLI for discovering, installing, enabling, disabling, and recommending Codex Skills at project scope. The MVP should validate the core workflow while keeping the architecture ready for a future local API, Web UI, registry, CI integration, and team governance.

## 2. Product scope

### In scope

- TypeScript and Node.js CLI.
- Discovery of Skills from local directories.
- Installation from Git repositories.
- `skill.yaml` metadata parsing and validation.
- Project configuration in `.codex/skills.yaml`.
- Enable and disable operations.
- Explainable, offline, rule-based recommendations.
- `doctor` diagnostics.
- Unit tests and CLI integration tests.
- Reusable core interfaces for future API and registry implementations.

### Out of scope for the MVP

- Web UI.
- Online Skill marketplace or hosted registry.
- Accounts, cloud sync, or team permissions.
- AI-based recommendations.
- Automatic execution of scripts contained in Skills.
- Editor plugins.

## 3. Architecture

The system is local-first. Core logic runs locally and depends only on the filesystem and Git when a Git installation is requested.

```text
skill-manager/
├── packages/
│   ├── core/
│   │   ├── discovery/
│   │   ├── manifest/
│   │   ├── installer/
│   │   ├── recommender/
│   │   └── registry/
│   ├── cli/
│   └── api/              # reserved; not implemented in MVP
├── schemas/
├── examples/
└── docs/
```

The CLI must call the core library through stable interfaces rather than implementing business logic directly. Future API and Web clients can reuse the same core package.

Initial source adapters:

- `LocalDirectorySource`
- `GitSource`

Reserved future adapters:

- `RegistrySource`
- `TeamCatalogSource`
- `NpmSource`

## 4. Metadata and configuration

Each Skill may include a `skill.yaml` file:

```yaml
name: frontend-testing-debugging
version: 1.2.0
description: Debug and test frontend applications
detect:
  files:
    - package.json
    - src/**/*.tsx
  dependencies:
    - react
    - next
use_when:
  - debugging frontend behavior
  - writing frontend tests
```

Project-level state lives in `.codex/skills.yaml` and is safe to commit:

```yaml
version: 1

skills:
  enabled:
    - name: frontend-testing-debugging
      source: git
      url: https://github.com/example/frontend-testing-debugging.git
      ref: v1.2.0
  disabled:
    - presentations
```

The project manifest records intent and source information; installed Skill content remains in the user-level Skill directory.

## 5. CLI

Initial commands:

```text
skill-manager init
skill-manager list
skill-manager inspect <name>
skill-manager install <git-url>
skill-manager enable <name>
skill-manager disable <name>
skill-manager recommend
skill-manager doctor
```

Behavior:

- `init` creates a project manifest.
- `list` shows discovered and installed Skills.
- `inspect` displays metadata and source information.
- `install` installs from a local directory or Git source without executing Skill scripts.
- `enable` writes a Skill entry to the current project manifest.
- `disable` removes it from the enabled set or records it as disabled, according to the chosen configuration model.
- `recommend` analyzes the project and reports explainable recommendations without changing files.
- `doctor` validates paths, metadata, versions, sources, and configuration consistency.

Future command placeholders include `sync`, `update`, `search`, and `serve`.

## 6. Recommendation engine

The MVP uses deterministic scoring rather than AI:

- file match: +2
- dependency match: +3
- project configuration match: +4
- task keyword match, when task text is supplied: +3

Recommendations must explain their evidence, for example:

```text
Recommended: frontend-testing-debugging
Reasons:
- React dependency detected
- TypeScript React files detected
- Skill is not enabled in this project
```

Recommendations are advisory. The system never enables a Skill automatically in the MVP.

## 7. Safety and error handling

- Show Git source, ref, and target path before installation.
- Prefer a pinned commit or tag over an unbounded branch.
- Validate `skill.yaml` before registering an installed Skill.
- Detect duplicate names, invalid metadata, and version conflicts.
- Never execute scripts found inside a Skill automatically.
- Provide dry-run or preview behavior for file changes where practical.
- Make failures actionable: identify the failed operation, path/source, and recovery suggestion.
- `doctor` must report missing installations, malformed manifests, and stale project entries.

Future versions may add signatures, trust levels, permissions, remote registry review, and team policies.

## 8. Testing strategy

Core tests cover:

- metadata parsing and validation;
- project configuration read/write;
- local Skill discovery;
- Git installation path handling;
- recommendation scoring and explanation;
- duplicate and invalid configuration cases.

CLI integration tests cover successful commands, invalid arguments, missing Skills, failed Git sources, and readable diagnostics.

## 9. Success criteria

The MVP is successful when a user can:

1. initialize a project manifest;
2. discover local Skills;
3. install a Skill from Git;
4. inspect its metadata;
5. enable or disable it for the current project;
6. receive a deterministic recommendation based on project files;
7. diagnose configuration and installation problems;
8. run the workflow offline except for the explicit Git installation step.


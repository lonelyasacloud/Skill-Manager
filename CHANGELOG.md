# Changelog

All notable user-facing changes are documented here.

## v1.0.0 — 2026-08-07

### Added

- Local dashboard and CLI for discovering Skills across project, user, system, and plugin locations.
- Search, category/status/source/risk filters, grouped dashboard layout, details panel, and project recommendations.
- GitHub Skill installation flow with safe classification of installed Skills.
- Real disable/restore lifecycle for project and user-controlled Skills, project-local operation records, and protected deletion rules.
- Static **Needs confirmation / 需确认** cues with user acknowledgement and a retained reason in the details view.
- Bilingual English and Simplified Chinese documentation, contribution guidance, and issue forms.

### Scope

- Skill Manager does not execute scripts found in Skills while scanning.
- System and plugin Skills are runtime-provided components; they are not deleted or directly lifecycle-managed by this tool.
- Static review cues are not security certifications.

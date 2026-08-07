# Skill Manager Web Frontend Modularization Design

## Goal

Replace the current single-file, layered-script dashboard implementation with small browser-native modules while preserving the current dashboard's appearance, API contract, stored configuration, and user-visible behavior.

## Scope

- Keep the Node.js web server and all existing `/api/*` routes unchanged unless a test exposes an API defect.
- Keep the no-build, no-framework, no-new-dependency approach.
- Move client behavior out of `packages/web/index.html` into focused ES modules served as static files.
- Preserve Chinese/English switching, Skill discovery, filters, filter persistence, details, review confirmation, enable/disable, delete, GitHub install, recommendations, activity, groups, and back-to-top.
- Add browser-independent tests for filter persistence and review-state helpers.

## Non-goals

- No visual redesign.
- No change to the Skill discovery roots, isolation format, or YAML configuration format.
- No new authentication, cloud synchronization, package registry, or external service.

## Architecture

`index.html` becomes the static shell: semantic controls, containers, and one stylesheet link plus one module entry point.

`packages/web/public/` contains the browser modules:

- `api.js`: typed-by-convention wrappers for Skills, recommendations, details, actions, and activity endpoints; every response is parsed defensively as JSON or a useful error.
- `state.js`: one application state object plus local-storage filter read/write/reset helpers.
- `render.js`: localized rendering of stats, filters, Skill groups, recommendations, filter-summary, and detail drawer markup.
- `app.js`: event wiring and orchestration; mutations refresh data while retaining the active view.
- `styles.css`: existing visual tokens and component styles, including responsive rules and explicit `[hidden]` behavior.

The server will serve `/public/*` only from the `packages/web/public` directory and reject traversal attempts. `index.html` will import `/public/app.js` as a module.

## Data Flow

1. `app.js` loads Skills and recommendations through `api.js`.
2. `state.js` restores filter values before `render.js` produces the list.
3. A mutation calls its API wrapper, updates returned config when relevant, then reloads the data while retaining filters.
4. The selected Skill detail is rendered from the loaded record; raw `SKILL.md` content loads on demand.
5. Review confirmation is persisted by `/api/review`; its UI label changes to confirmed while the rule reason remains visible.

## Error Handling

- All action APIs show a single concise status message.
- Non-JSON responses become readable operation errors rather than JSON parser exceptions.
- Initial loading displays a retry state for both the list and recommendations.
- No mutation changes local state before the server confirms success.

## Verification

- Unit-test pure filter-state helpers and API error parsing.
- Keep `npm run check:web`, updated to syntax-check all public modules.
- Run core tests and CLI doctor.
- Browser smoke test: load, search plus source filter, clear filters, open a detail, inspect confirmation state, collapse/expand, and verify no console errors.
- Narrow-screen browser smoke test at 390px: no horizontal overflow and all filter controls available.

## Compatibility and Safety

- Runtime state remains under `.skill-manager/`, which stays Git-ignored.
- The server does not execute any Skill-provided script.
- The existing actual disable/restore mechanism and its guarded direct-directory rules remain in core unchanged.

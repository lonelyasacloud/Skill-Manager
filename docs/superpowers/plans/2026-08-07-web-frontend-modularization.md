# Skill Manager Web Frontend Modularization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the layered single-file dashboard scripts with focused browser-native modules while retaining every existing user-facing feature.

**Architecture:** Keep `packages/web/server.js` as the Node HTTP API and static-file host. Move client state, API calls, rendering, and event orchestration into `packages/web/public/`, with pure helpers extracted for Node tests. `index.html` becomes a semantic shell that loads a single ES module entry point.

**Tech Stack:** Node.js built-ins, browser ES modules, `node:test`, existing local HTTP server.

## Global Constraints

- No new runtime or build dependencies.
- Preserve all current `/api/*` paths and YAML configuration format.
- Preserve Chinese/English labels and existing dashboard interactions.
- Do not execute Skill-provided scripts.
- Keep `.skill-manager/` runtime state Git-ignored.
- Work on `main` is authorized by the user for this refactor.

---

### Task 1: Create pure client state helpers and regression tests

**Files:**
- Create: `packages/web/public/state.js`
- Create: `packages/web/test/state.test.js`

**Interfaces:**
- Produces: `defaultFilters()`, `normalizeFilters(value)`, `hasActiveFilters(filters)`, `filterSummary(filters, labels)`, `readStoredFilters(storage)`, `writeStoredFilters(storage, filters)`.
- Consumes: browser-like storage object with `getItem(key)` and `setItem(key, value)`.

- [x] **Step 1: Write the failing tests**

```js
test('normalizes malformed saved filters to defaults', () => {
  assert.deepEqual(normalizeFilters({ q: 'html', source: 'system-plugin' }), {
    q: 'html', category: 'all', filter: 'all', source: 'system-plugin', risk: 'all'
  });
});

test('summarizes all active filters for the visible reset bar', () => {
  assert.equal(filterSummary({ q: 'html', category: 'all', filter: 'all', source: 'system-plugin', risk: 'all' }, labels), '搜索：html · 来源：系统/插件');
});
```

- [x] **Step 2: Run the targeted test and verify it fails**

Run: `node --test packages/web/test/state.test.js`

Expected: FAIL because `packages/web/public/state.js` does not exist.

- [x] **Step 3: Implement minimal state helpers**

```js
export const defaultFilters = () => ({ q: '', category: 'all', filter: 'all', source: 'all', risk: 'all' });
export const normalizeFilters = value => ({ ...defaultFilters(), ...(value && typeof value === 'object' ? value : {}) });
export const hasActiveFilters = filters => Object.values(normalizeFilters(filters)).some(value => value && value !== 'all');
```

- [x] **Step 4: Run the targeted test and verify it passes**

Run: `node --test packages/web/test/state.test.js`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add packages/web/public/state.js packages/web/test/state.test.js
git commit -m "test: cover dashboard filter state"
```

### Task 2: Extract safe API and rendering modules

**Files:**
- Create: `packages/web/public/api.js`
- Create: `packages/web/public/render.js`
- Create: `packages/web/public/styles.css`

**Interfaces:**
- `api.js` produces `getDashboard()`, `getSkill(name)`, `toggleSkill(name, on)`, `reviewSkill(name)`, `installSkill(url)`, `deleteSkill(name)`, `getActivity()`.
- `render.js` produces `renderDashboard(root, model)`, `renderDetail(drawer, skill, content)`, and `escapeHtml(value)`.
- `styles.css` owns all existing dashboard styles and explicit `[hidden]` rules.

- [x] **Step 1: Create a failing syntax test for module files**

```js
test('web public modules are present', async () => {
  for (const file of ['api.js', 'render.js', 'styles.css']) {
    await access(new URL(`../public/${file}`, import.meta.url));
  }
});
```

- [x] **Step 2: Run the targeted test and verify it fails**

Run: `node --test packages/web/test/public-files.test.js`

Expected: FAIL because the module files do not exist.

- [x] **Step 3: Implement the modules**

```js
const request = async (path, options) => {
  const response = await fetch(path, options);
  const text = await response.text();
  const body = text ? JSON.parse(text) : {};
  if (!response.ok) throw new Error(body.error || '操作失败');
  return body;
};
```

- [x] **Step 4: Run module syntax checks and targeted tests**

Run: `node --check packages/web/public/api.js && node --check packages/web/public/render.js && node --test packages/web/test/public-files.test.js`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add packages/web/public packages/web/test/public-files.test.js
git commit -m "refactor: extract dashboard presentation modules"
```

### Task 3: Replace the page shell and wire application events

**Files:**
- Modify: `packages/web/index.html`
- Create: `packages/web/public/app.js`
- Modify: `packages/web/server.js`
- Modify: `scripts/check-web.mjs`

**Interfaces:**
- `app.js` imports state, API, and render modules and owns all DOM event listeners.
- `server.js` maps `/public/<file>` to `packages/web/public/<file>` after checking that the resolved path remains inside the public directory.
- `check-web.mjs` syntax-checks `index.html` inline scripts plus every `.js` file under `packages/web/public/`.

- [x] **Step 1: Write the failing static-file and shell tests**

```js
test('dashboard shell loads the modular entry point', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<script type="module" src="\/public\/app\.js"><\/script>/);
});
```

- [x] **Step 2: Run the targeted test and verify it fails**

Run: `node --test packages/web/test/shell.test.js`

Expected: FAIL because the legacy inline script shell remains.

- [x] **Step 3: Implement the modular shell and events**

```js
document.querySelector('#q').addEventListener('input', () => refreshView());
document.querySelector('#clearFilters').addEventListener('click', () => {
  state.filters = defaultFilters();
  writeStoredFilters(localStorage, state.filters);
  refreshView();
});
```

- [x] **Step 4: Run checks and targeted tests**

Run: `npm run check:web && node --test packages/web/test/shell.test.js`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add packages/web/index.html packages/web/public/app.js packages/web/server.js scripts/check-web.mjs packages/web/test/shell.test.js
git commit -m "refactor: modularize dashboard application"
```

### Task 4: Run full regression verification and update documentation

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: final modular dashboard and existing `npm` scripts.
- Produces: documented local startup instructions that remain accurate after static module hosting.

- [x] **Step 1: Run all automated verification**

Run: `npm run check:web && npm test && node packages/cli/src/index.js doctor`

Expected: all web syntax checks, all tests, and every configured enabled Skill report success.

- [x] **Step 2: Run browser regression flow**

```text
Open localhost:4317 → search html + choose system/plugin → inspect filter summary → clear filters → open html-ppt → inspect one review card → close drawer → collapse all → expand all.
```

Expected: no console errors, html-ppt reappears after clear, one review card, and group state changes.

- [x] **Step 3: Run narrow-screen browser regression**

```text
Set viewport to 390×844 → reload → verify search and all four select controls are visible → verify document width does not exceed viewport → reset viewport.
```

Expected: no horizontal overflow and all controls remain available.

- [x] **Step 4: Update README if startup or static hosting behavior changed**

```md
The dashboard is served locally by `npm run web` and requires no build step or external runtime dependency.
```

- [x] **Step 5: Commit**

```bash
git add README.md
git commit -m "docs: describe modular local dashboard"
```

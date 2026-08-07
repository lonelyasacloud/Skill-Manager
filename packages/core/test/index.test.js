import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSimpleYaml, readConfig, writeConfig, recommend, discover, readManifest } from '../src/index.js';
import { mkdtemp, readFile, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('parses skill metadata with nested detection and use_when', () => {
  const result = parseSimpleYaml(`name: demo\nversion: 1.0.0\ndetect:\n  files:\n    - package.json\n  dependencies:\n    - react\nuse_when:\n  - frontend`);
  assert.deepEqual(result, {
    name: 'demo', version: '1.0.0',
    detect: { files: ['package.json'], dependencies: ['react'] },
    useWhen: ['frontend']
  });
});

test('writes and reads project Skill config as YAML', async () => {
  const project = await mkdtemp(path.join(tmpdir(), 'skill-manager-'));
  await writeConfig(project, { version: 1, enabled: ['demo'], disabled: ['old'] });
  const file = await readFile(path.join(project, '.skill-manager', 'skills.yaml'), 'utf8');
  assert.match(file, /enabled:/);
  assert.deepEqual(await readConfig(project), { version: 1, enabled: ['demo'], disabled: ['old'], reviewed: [] });
});

test('persists user review confirmations in project Skill config', async () => {
  const project = await mkdtemp(path.join(tmpdir(), 'skill-manager-review-'));
  await writeConfig(project, { version: 1, enabled: [], disabled: [], reviewed: ['imagegen'] });
  assert.deepEqual((await readConfig(project)).reviewed, ['imagegen']);
});

test('recommends a Skill when a recursive file glob matches', () => {
  const skills = [{ manifest: { name: 'frontend', version: '1', detect: { files: ['src/**/*.tsx'] } } }];
  const result = recommend({ files: ['src/App.tsx'], dependencies: [] }, skills, { enabled: [], disabled: [] });
  assert.equal(result[0].skill.manifest.name, 'frontend');
  assert.match(result[0].reasons[0], /文件/);
});

test('discovers native Codex SKILL.md directories', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'codex-skills-'));
  await mkdir(path.join(root, 'native-demo'), { recursive: true });
  await writeFile(path.join(root, 'native-demo', 'SKILL.md'), '# Native Demo\n\nUseful demo skill.');
  const result = await discover([root]);
  assert.equal(result[0].manifest.name, 'native-demo');
  assert.equal(result[0].source, 'codex');
});

test('discovers Skills inside hidden Codex system directories', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'codex-hidden-'));
  await mkdir(path.join(root, '.system', 'hidden-demo'), { recursive: true });
  await writeFile(path.join(root, '.system', 'hidden-demo', 'SKILL.md'), '# Hidden Demo');
  const result = await discover([root]);
  assert.equal(result[0].manifest.name, 'hidden-demo');
});

test('extracts a useful description from native SKILL.md', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'skill-description-'));
  await mkdir(path.join(root, 'demo'), { recursive: true });
  await writeFile(path.join(root, 'demo', 'SKILL.md'), '# Demo Skill\n\nHelps review code with concise, actionable feedback.\n\n## Usage');
  const manifest = await readManifest(path.join(root, 'demo'));
  assert.equal(manifest.description, 'Helps review code with concise, actionable feedback.');
});

test('parses SKILL.md frontmatter without leaking YAML into the description', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'skill-frontmatter-'));
  await mkdir(path.join(root, 'frontmatter-demo'), { recursive: true });
  await writeFile(path.join(root, 'frontmatter-demo', 'SKILL.md'), '---\nname: frontmatter-demo\ndescription: >\n  Clean description for the list.\n---\n\n# Details');
  const manifest = await readManifest(path.join(root, 'frontmatter-demo'));
  assert.equal(manifest.name, 'frontmatter-demo');
  assert.equal(manifest.description, 'Clean description for the list.');
});

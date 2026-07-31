import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSimpleYaml, readConfig, writeConfig, recommend } from '../src/index.js';
import { mkdtemp, readFile } from 'node:fs/promises';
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
  assert.deepEqual(await readConfig(project), { version: 1, enabled: ['demo'], disabled: ['old'] });
});

test('recommends a Skill when a recursive file glob matches', () => {
  const skills = [{ manifest: { name: 'frontend', version: '1', detect: { files: ['src/**/*.tsx'] } } }];
  const result = recommend({ files: ['src/App.tsx'], dependencies: [] }, skills, { enabled: [], disabled: [] });
  assert.equal(result[0].skill.manifest.name, 'frontend');
  assert.match(result[0].reasons[0], /文件/);
});

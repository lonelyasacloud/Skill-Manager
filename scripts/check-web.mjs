import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const html = await readFile('packages/web/index.html', 'utf8');
const dir = await mkdtemp(path.join(tmpdir(), 'skill-manager-web-'));
try {
  const matches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  for (const [index, match] of matches.entries()) {
    const file = path.join(dir, `script-${index}.mjs`);
    await writeFile(file, match[1]);
    await exec(process.execPath, ['--check', file]);
  }
  const modules = (await readdir('packages/web/public')).filter(file => file.endsWith('.js'));
  for (const module of modules) await exec(process.execPath, ['--check', `packages/web/public/${module}`]);
  console.log(`Web scripts OK (${matches.length + modules.length})`);
} finally {
  await rm(dir, { recursive: true, force: true });
}

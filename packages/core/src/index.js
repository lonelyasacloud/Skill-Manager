import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const exec = promisify(execFile);

export const storeRoot = () => process.env.SKILL_MANAGER_HOME || path.join(os.homedir(), '.skill-manager', 'skills');

export function parseSimpleYaml(text) {
  const root = {}; const stack = [{ indent: -1, value: root }];
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    const indent = raw.match(/^\s*/)[0].length, line = raw.trim();
    while (stack.length > 1 && indent <= stack.at(-1).indent) stack.pop();
    const parent = stack.at(-1).value; const item = line.match(/^-\s*(.*)$/);
    if (item) { if (!Array.isArray(parent)) continue; parent.push(item[1].replace(/^['"]|['"]$/g, '')); continue; }
    const m = line.match(/^([\w-]+):\s*(.*)$/); if (!m) continue;
    const key = m[1].replace(/[-_]([a-z])/g, (_, c) => c.toUpperCase()), value = m[2];
    if (value) parent[key] = value.replace(/^['"]|['"]$/g, '');
    else { const next = {}; parent[key] = next; stack.push({ indent, value: next }); }
    const nextLine = text.split(/\r?\n/)[text.split(/\r?\n/).indexOf(raw) + 1] || '';
    if (nextLine.trim().startsWith('-')) { parent[key] = []; stack.pop(); stack.push({ indent, value: parent[key] }); }
  }
  return root;
}

export async function readManifest(dir) { try { return parseSimpleYaml(await fs.readFile(path.join(dir, 'skill.yaml'), 'utf8')); } catch { const text = await fs.readFile(path.join(dir, 'SKILL.md'), 'utf8'); const front = text.match(/^---\s*\n([\s\S]*?)\n---\s*(?:\n|$)/); if (front) { const meta = parseSimpleYaml(front[1]); const folded = front[1].match(/description:\s*[>|-]?\s*\n((?:[ \t]+.*\n?)+)/); if (folded) meta.description = folded[1].split(/\r?\n/).map(x => x.trim()).filter(Boolean).join(' '); if (meta.description) meta.description = String(meta.description).trim(); return { name: meta.name || path.basename(dir), version: meta.version || 'native', description: meta.description || 'Codex Skill', ...meta }; } const title = text.match(/^#\s+(.+)$/m)?.[1]; const description = text.split(/\r?\n\s*\r?\n/).map(x => x.trim()).find(x => x && !x.startsWith('#')) || title || 'Codex Skill'; return { name: path.basename(dir), version: 'native', description }; } }
export async function discover(roots = [storeRoot(), path.join(process.cwd(), '.agents', 'skills'), path.join(process.cwd(), '.codex', 'skills'), path.join(os.homedir(), '.codex', 'skills'), path.join(os.homedir(), '.codex', 'plugins', 'cache')]) {
  const explicitRoots = arguments.length > 0; const found = []; const visit = async (dir, source) => { let entries; try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
    if (entries.some(e => e.isFile() && e.name === 'skill.yaml' || e.isFile() && e.name === 'SKILL.md')) { try { const manifest = await readManifest(dir); if (manifest.name) found.push({ manifest, path: dir, source }); } catch {} return; }
    for (const e of entries) if (e.isDirectory() && !['.git', 'node_modules'].includes(e.name)) await visit(path.join(dir, e.name), source);
  }; for (const root of roots) await visit(root, explicitRoots ? 'codex' : (root.includes('.codex') ? 'codex' : 'local')); return found;
}
const configDir = project => process.env.SKILL_MANAGER_CONFIG_DIR || path.join(project, '.skill-manager');
const configYaml = config => `version: 1\nskills:\n  enabled:\n${config.enabled.map(x => `    - ${x}`).join('\n')}\n  disabled:\n${config.disabled.map(x => `    - ${x}`).join('\n')}\n  reviewed:\n${(config.reviewed || []).map(x => `    - ${x}`).join('\n')}\n`;
export async function readConfig(project = process.cwd()) { for (const file of [path.join(project, '.codex', 'skills.yaml'), path.join(configDir(project), 'skills.yaml'), path.join(project, '.codex', 'skills.json'), path.join(configDir(project), 'skills.json')]) { try { const value = file.endsWith('.json') ? JSON.parse(await fs.readFile(file, 'utf8')) : parseSimpleYaml(await fs.readFile(file, 'utf8')); const list = x => Array.isArray(x) ? x : []; return { version: 1, enabled: list(value.skills?.enabled || value.enabled), disabled: list(value.skills?.disabled || value.disabled), reviewed: list(value.skills?.reviewed || value.reviewed) }; } catch {} } return { version: 1, enabled: [], disabled: [], reviewed: [] }; }
export async function writeConfig(project, config) { const codexDir = path.join(project, '.codex'); const codexFile = path.join(codexDir, 'skills.yaml'); let dir = configDir(project); let file = path.join(dir, 'skills.yaml'); try { await fs.access(codexFile); dir = codexDir; file = codexFile; } catch {} await fs.mkdir(dir, { recursive: true }); await fs.writeFile(file, configYaml(config)); }
export async function installGit(url, ref) { await fs.mkdir(storeRoot(), { recursive: true }); const name = url.split('/').pop().replace(/\.git$/, ''); const dest = path.join(storeRoot(), name); await exec('git', ['clone', '--depth', '1', ...(ref ? ['--branch', ref] : []), url, dest]); return { name, path: dest, source: url }; }
export async function removeInstalled(dir) { const root = path.resolve(storeRoot()); const target = path.resolve(dir); if (target === root || !target.startsWith(`${root}${path.sep}`)) throw new Error('只能删除 Skill Manager 安装目录中的 Skill'); await fs.rm(target, { recursive: true, force: true }); return { path: target }; }
export async function removeUserSkill(dir) { const root = path.resolve(os.homedir(), '.codex', 'skills'); const target = path.resolve(dir); if (target === root || !target.startsWith(`${root}${path.sep}`) || target.includes(`${path.sep}.system${path.sep}`)) throw new Error('只能删除用户安装的 Skill'); await fs.rm(target, { recursive: true, force: true }); return { path: target }; }
const isolationRoot = project => path.join(project, '.skill-manager', 'disabled');
const isolationIndex = project => path.join(project, '.skill-manager', 'disabled.json');
const managedRoots = project => [path.join(project, '.agents', 'skills'), path.join(project, '.codex', 'skills'), path.join(os.homedir(), '.codex', 'skills')].map(x => path.resolve(x));
const isolatedId = name => encodeURIComponent(String(name));
export async function disableSkill(dir, name, project = process.cwd()) { const source = path.resolve(dir); const root = managedRoots(project).find(candidate => path.dirname(source) === candidate); if (!root || source.includes(`${path.sep}.system${path.sep}`)) throw new Error('只能停用用户或当前项目的直接 Skill 目录'); const id = isolatedId(name); const destination = path.join(isolationRoot(project), id); try { await fs.access(destination); throw new Error('隔离目录已存在，拒绝覆盖'); } catch (error) { if (error.code !== 'ENOENT') throw error; } let index = {}; try { index = JSON.parse(await fs.readFile(isolationIndex(project), 'utf8')); } catch {} if (index[name]) throw new Error('该 Skill 已经停用'); await fs.mkdir(isolationRoot(project), { recursive: true }); await fs.rename(source, destination); index[name] = { originalPath: source, disabledPath: destination, disabledAt: new Date().toISOString() }; await fs.writeFile(isolationIndex(project), JSON.stringify(index, null, 2)); return index[name]; }
export async function enableSkill(name, project = process.cwd()) { let index; try { index = JSON.parse(await fs.readFile(isolationIndex(project), 'utf8')); } catch { throw new Error('找不到停用记录'); } const entry = index[name]; if (!entry) throw new Error('找不到停用记录'); const allowed = managedRoots(project).some(root => path.dirname(path.resolve(entry.originalPath)) === root); if (!allowed) throw new Error('恢复路径不在允许范围内'); try { await fs.access(entry.originalPath); throw new Error('原路径已存在，拒绝覆盖'); } catch (error) { if (error.code !== 'ENOENT') throw error; } await fs.mkdir(path.dirname(entry.originalPath), { recursive: true }); await fs.rename(entry.disabledPath, entry.originalPath); delete index[name]; await fs.writeFile(isolationIndex(project), JSON.stringify(index, null, 2)); return { name, path: entry.originalPath }; }
const globMatch = (file, glob) => { if (glob.includes('**/')) { const [prefix, suffix] = glob.split('**/'); return file.startsWith(prefix) && file.endsWith(suffix.replace('*', '')); } const suffix = glob.replace('*', ''); return glob.includes('*') ? file.endsWith(suffix) : file === glob; };
export function recommend(project, skills, config, task = '') { return skills.map(s => { let score = 0; const reasons = []; const d = s.manifest.detect || {}; if ((d.dependencies || []).some(x => project.dependencies.includes(x))) { score += 3; reasons.push('项目依赖匹配'); } if ((d.files || []).some(x => project.files.some(f => globMatch(f, x)))) { score += 2; reasons.push('项目文件匹配'); } if ((s.manifest.useWhen || []).some(x => task.toLowerCase().includes(x.toLowerCase()))) { score += 3; reasons.push('任务描述匹配'); } if (score === 0 && s.source === 'local') { score = 1; reasons.push('当前项目已安装'); } return { skill: s, score, reasons }; }).filter(x => x.score > 0 && !config.enabled.includes(x.skill.manifest.name)).sort((a, b) => b.score - a.score || a.skill.manifest.name.localeCompare(b.skill.manifest.name)); }
export async function scanProject(project) { let files = [], dependencies = []; try { files = await walk(project); const pkg = JSON.parse(await fs.readFile(path.join(project, 'package.json'), 'utf8')); dependencies = Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }); } catch {} return { files, dependencies }; }
async function walk(dir, prefix = '') { const out = []; for (const e of await fs.readdir(dir, { withFileTypes: true })) { if (['node_modules', '.git', '.skill-manager'].includes(e.name)) continue; const rel = path.join(prefix, e.name); if (e.isDirectory()) out.push(...await walk(path.join(dir, e.name), rel)); else out.push(rel); } return out; }

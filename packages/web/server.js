import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { discover, readConfig, writeConfig, recommend, scanProject } from '../core/src/index.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const project = process.env.SKILL_MANAGER_PROJECT || process.cwd();
const packageMap = async () => { try { return JSON.parse(await readFile(path.join(project, 'skills-lock.json'), 'utf8')).skills || {}; } catch { return {}; } };
const enrich = async skills => { const map = await packageMap(); return skills.map(s => ({ ...s, packageName: map[s.manifest.name]?.source || (s.source === 'codex' ? 'Codex system' : 'Local skills'), description: s.manifest.description || 'Codex Skill', category: s.source === 'codex' ? '系统 Skill' : '项目 Skill' })); };
const json = (res, value, code = 200) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(value)); };
const body = req => new Promise(resolve => { let data = ''; req.on('data', x => data += x); req.on('end', () => resolve(data ? JSON.parse(data) : {})); });

const server = http.createServer(async (req, res) => {
  try {
    if (req.url === '/api/skills') { const [skills, config] = await Promise.all([discover(), readConfig(project)]); return json(res, { skills: await enrich(skills), config }); }
    if (req.url === '/api/recommendations') { const [skills, config] = await Promise.all([discover(), readConfig(project)]); return json(res, recommend(await scanProject(project), await enrich(skills), config)); }
    if (req.url === '/api/config' && req.method === 'POST') { const data = await body(req); await writeConfig(project, data); return json(res, data); }
    if (req.url === '/' || req.url === '/index.html') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(await readFile(path.join(root, 'index.html'))); }
    res.writeHead(404); res.end('Not found');
  } catch (error) { json(res, { error: error.message }, 500); }
});
const port = Number(process.env.PORT || 4317);
server.listen(port, () => console.log(`Skill Manager: http://localhost:${port}`));

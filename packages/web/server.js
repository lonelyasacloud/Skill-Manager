import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { discover, readConfig, writeConfig, recommend, scanProject } from '../core/src/index.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const project = process.env.SKILL_MANAGER_PROJECT || process.cwd();
const packageMap = async () => { try { return JSON.parse(await readFile(path.join(project, 'skills-lock.json'), 'utf8')).skills || {}; } catch { return {}; } };
const classify = name => { const n = name.toLowerCase(); if (/test|debug|review|lint|quality/.test(n)) return '测试与质量'; if (/security|secure|attack|threat/.test(n)) return '安全'; if (/doc|write|pdf|presentation|slide/.test(n)) return '文档与知识'; if (/data|analytic|spreadsheet|report|kpi/.test(n)) return '数据与分析'; if (/react|frontend|web|design|figma|image/.test(n)) return '设计与前端'; if (/agent|cave|workflow|automation|commit/.test(n)) return 'Agent 与工作流'; return '其他'; };
const enrich = async skills => { const map = await packageMap(); return Promise.all(skills.map(async s => { let content = ''; try { content = await readFile(path.join(s.path, 'SKILL.md'), 'utf8'); } catch {} const rules = [[/\b(curl|wget|fetch\(|https?:\/\/)/i, '包含外部网络访问'], [/\brm\s+-rf\b/i, '包含递归删除命令'], [/\b(chmod\s+\+x|child_process|exec\()/i, '包含脚本执行或权限修改']]; const matches = rules.filter(([pattern]) => pattern.test(content)).map(([, reason]) => reason); const risk = matches.length ? 'review' : 'low'; return { ...s, packageName: map[s.manifest.name]?.source || (s.source === 'codex' ? 'Codex system' : 'Local skills'), description: String(s.manifest.description || 'Codex Skill').replace(/[#*_`]/g, '').replace(/\s+/g, ' ').slice(0, 180), category: classify(s.manifest.name), risk, riskReasons: matches }; })); };
const json = (res, value, code = 200) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(value)); };
const body = req => new Promise(resolve => { let data = ''; req.on('data', x => data += x); req.on('end', () => resolve(data ? JSON.parse(data) : {})); });

const server = http.createServer(async (req, res) => {
  try {
    if (req.url === '/api/skills') { const [skills, config] = await Promise.all([discover(), readConfig(project)]); return json(res, { skills: await enrich(skills), config }); }
    if (req.url === '/api/recommendations') { const [skills, config] = await Promise.all([discover(), readConfig(project)]); const enriched = await enrich(skills); const result = recommend(await scanProject(project), enriched, config); const fallback = enriched.filter(s => s.source === 'local' && !config.enabled.includes(s.manifest.name) && !result.some(r => r.skill.manifest.name === s.manifest.name)).map(skill => ({ skill, score: 1, reasons: ['当前项目已安装，尚未启用'] })); return json(res, [...result, ...fallback]); }
    if (req.url.startsWith('/api/skill/')) { const name = decodeURIComponent(req.url.slice('/api/skill/'.length)); const skill = (await discover()).find(x => x.manifest.name === name); if (!skill) return json(res, { error: 'Skill not found' }, 404); return json(res, { content: await readFile(path.join(skill.path, 'SKILL.md'), 'utf8') }); }
    if (req.url === '/api/config' && req.method === 'POST') { const data = await body(req); await writeConfig(project, data); return json(res, data); }
    if (req.url === '/' || req.url === '/index.html') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(await readFile(path.join(root, 'index.html'))); }
    res.writeHead(404); res.end('Not found');
  } catch (error) { json(res, { error: error.message }, 500); }
});
const port = Number(process.env.PORT || 4317);
server.listen(port, () => console.log(`Skill Manager: http://localhost:${port}`));

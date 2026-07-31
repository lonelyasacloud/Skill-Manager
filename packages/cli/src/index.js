#!/usr/bin/env node
import fs from 'node:fs/promises';
import { discover, readManifest, readConfig, writeConfig, installGit, recommend, scanProject } from '../../core/src/index.js';
const [command, ...args] = process.argv.slice(2); const project = process.cwd();
const help = () => console.log('skill-manager <init|list|inspect|install|enable|disable|recommend|doctor>');
try {
  if (!command || command === '--help') help();
  else if (command === 'init') { await writeConfig(project, { version: 1, enabled: [], disabled: [] }); console.log('Created project Skill configuration'); }
  else if (command === 'list') for (const s of await discover()) console.log(`${s.manifest.name}@${s.manifest.version}  ${s.path}`);
  else if (command === 'inspect') { const s = (await discover()).find(x => x.manifest.name === args[0]); if (!s) throw Error(`Skill not found: ${args[0]}`); console.log(JSON.stringify(s.manifest, null, 2)); }
  else if (command === 'install') { if (!args[0]) throw Error('Usage: install <git-url> [ref]'); console.log(`Installing ${args[0]}`); console.log(await installGit(args[0], args[1])); }
  else if (command === 'enable' || command === 'disable') { const name = args[0]; if (!name) throw Error(`Usage: ${command} <name>`); const c = await readConfig(project); c.enabled = c.enabled.filter(x => x !== name); c.disabled = c.disabled.filter(x => x !== name); (command === 'enable' ? c.enabled : c.disabled).push(name); await writeConfig(project, c); console.log(`${command}d ${name}`); }
  else if (command === 'recommend') { const c = await readConfig(project), skills = await discover(), result = recommend(await scanProject(project), skills, c, args.join(' ')); for (const r of result) console.log(`${r.skill.manifest.name} (${r.score}): ${r.reasons.join(', ')}`); }
  else if (command === 'doctor') { const c = await readConfig(project), skills = await discover(), names = new Set(skills.map(x => x.manifest.name)); for (const name of c.enabled) if (!names.has(name)) console.log(`Missing enabled Skill: ${name}`); else console.log(`OK: ${name}`); }
  else help();
} catch (error) { console.error(`Error: ${error.message}`); process.exitCode = 1; }

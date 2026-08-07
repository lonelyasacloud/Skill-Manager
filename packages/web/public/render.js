export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

export const originOf = skill => skill.origin || ((skill.path || '').includes('/.agents/skills/') ? 'project' : (skill.path || '').includes('/.codex/plugins/cache') ? 'plugin' : (skill.path || '').includes('/.codex/skills/.system') ? 'system' : (skill.path || '').includes('/.codex/skills/') ? 'user' : 'local');

export const labels = {
  zh: {
    category: {}, filter: { enabled: '已启用', available: '待启用' }, source: { project: '当前项目', user: '用户安装', system: 'Codex 内置', plugin: '插件', 'system-plugin': '系统 / 插件' }, risk: { low: '低风险', review: '需确认' }
  },
  en: {
    category: {}, filter: { enabled: 'Enabled', available: 'Available' }, source: { project: 'Project', user: 'User installed', system: 'Codex system', plugin: 'Plugin', 'system-plugin': 'System / plugins' }, risk: { low: 'Low risk', review: 'Needs confirmation' }
  }
};

export const matchesFilters = (skill, filters, config) => {
  const text = `${skill.manifest.name} ${skill.packageName} ${skill.description}`.toLowerCase();
  const enabled = skill.source === 'codex' || !config.disabled.includes(skill.manifest.name);
  const origin = originOf(skill);
  return (!filters.q || text.includes(filters.q.toLowerCase())) &&
    (filters.category === 'all' || skill.category === filters.category) &&
    (filters.filter === 'all' || (filters.filter === 'enabled' ? enabled : !enabled)) &&
    (filters.source === 'all' || (filters.source === 'system-plugin' ? ['system', 'plugin'].includes(origin) : origin === filters.source)) &&
    (filters.risk === 'all' || skill.risk === filters.risk);
};

export const renderStats = (root, state) => {
  const stats = [
    ['项目 Skill', state.skills.filter(skill => originOf(skill) === 'project').length, 'project'],
    ['系统/插件', state.skills.filter(skill => ['system', 'plugin'].includes(originOf(skill))).length, 'system-plugin'],
    ['已启用', state.skills.filter(skill => skill.source === 'codex' || !state.config.disabled.includes(skill.manifest.name)).length, 'enabled'],
    ['已停用', state.skills.filter(skill => state.config.disabled.includes(skill.manifest.name)).length, 'available']
  ];
  root.innerHTML = stats.map(([label, count, filter]) => `<button class="stat" data-filter-stat="${filter}"><span>${label}</span><b>${count}</b></button>`).join('');
};

const riskLabel = (skill, config) => skill.risk === 'review' ? (config.reviewed.includes(skill.manifest.name) ? '✓ 已确认' : '⚠️ 需确认') : '· 低风险';

export const renderSkills = (root, state, filters) => {
  const skills = state.skills.filter(skill => matchesFilters(skill, filters, state.config));
  const groups = skills.reduce((all, skill) => {
    const key = `${skill.category} · ${skill.packageName}`;
    (all[key] ||= []).push(skill);
    return all;
  }, {});
  root.innerHTML = Object.entries(groups).map(([title, entries]) => {
    const shouldOpen = ['project', 'user'].includes(originOf(entries[0]));
    return `<details class="group" ${shouldOpen ? 'open' : ''}><summary class="grouphead"><b>${escapeHtml(title)}</b><span class="pill">${entries.length} 个</span></summary><div class="groupbody">${entries.map(skill => {
      const name = skill.manifest.name;
      const enabled = skill.source === 'codex' || !state.config.disabled.includes(name);
      const protectedSkill = ['system', 'plugin'].includes(originOf(skill));
      return `<article class="row" data-skill="${escapeHtml(name)}"><div><div class="title">${escapeHtml(name)} <span class="risk ${skill.risk}">${riskLabel(skill, state.config)}</span></div><div class="meta">${escapeHtml(skill.description)}</div><button class="secondary" data-action="detail" data-name="${escapeHtml(name)}">查看详情</button></div><div class="row-actions">${protectedSkill ? `<span class="pill">${originOf(skill) === 'system' ? '系统可用' : '插件可用'}</span>` : `<button class="${enabled ? 'off' : ''}" data-action="toggle" data-name="${escapeHtml(name)}" data-on="${enabled ? 'false' : 'true'}">${enabled ? '停用' : '启用'}</button>${originOf(skill) === 'user' ? `<button class="danger" data-action="delete" data-name="${escapeHtml(name)}">删除</button>` : ''}`}</div></article>`;
    }).join('')}</div></details>`;
  }).join('') || '<p class="muted empty">没有匹配的 Skill</p>';
  return skills.length;
};

export const renderRecommendations = (root, recommendations) => {
  root.innerHTML = recommendations?.length ? recommendations.slice(0, 8).map(item => `<article class="row recommendation"><div><div class="title">${escapeHtml(item.skill.manifest.name)}</div><div class="meta">${escapeHtml(item.reasons.join('、'))}</div></div><div class="row-actions"><span class="pill">${item.score}</span><button data-action="toggle" data-name="${escapeHtml(item.skill.manifest.name)}" data-on="true">启用</button></div></article>`).join('') : '<p class="muted empty">暂无推荐</p>';
};

export const renderDetail = (drawer, skill, config, content) => {
  const confirmed = config.reviewed.includes(skill.manifest.name);
  const review = skill.risk === 'review' ? `<section class="review-note"><b>${confirmed ? '已由本项目用户确认' : '需要你确认'}</b><span>${escapeHtml((skill.riskReasons || ['请阅读 SKILL.md']).join('；'))}</span><small>这是静态规则提示，不是安全结论。确认代表你已核对其与当前项目的权限边界。${confirmed ? '原始提示会保留在此处，便于追溯。' : ''}</small>${confirmed ? '' : `<button data-action="review" data-name="${escapeHtml(skill.manifest.name)}">标记为已确认</button>`}</section>` : '';
  drawer.querySelector('#detailName').textContent = skill.manifest.name;
  drawer.querySelector('#detailMeta').innerHTML = `<b>状态：</b>${skill.source === 'codex' ? '运行时可用' : (config.disabled.includes(skill.manifest.name) ? '项目已停用' : '项目已启用')}　<b>分类：</b>${escapeHtml(skill.category)}<br><b>来源：</b>${escapeHtml(skill.packageName)}　<b>版本：</b>${escapeHtml(skill.version || 'native')}　<b>风险：</b>${skill.risk === 'review' ? (confirmed ? '已确认（仍保留自动检查记录）' : '需确认（自动检查提示）') : '低风险'}<br><b>更新时间：</b>${skill.modifiedAt ? new Date(skill.modifiedAt).toLocaleString() : '未知'}<br><b>路径：</b><code>${escapeHtml(skill.path || '未知')}</code>`;
  drawer.querySelector('#detailDesc').innerHTML = `${escapeHtml(skill.description)}${review}`;
  drawer.querySelector('#detailBody').textContent = content || '加载中…';
  drawer.classList.add('open');
};

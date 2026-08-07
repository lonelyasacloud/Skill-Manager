import { getActivity, getDashboard, getSkill, installSkill, deleteSkill, reviewSkill, toggleSkill } from './api.js';
import { defaultFilters, filterSummary, hasActiveFilters, readStoredFilters, writeStoredFilters } from './state.js';
import { labels, renderDetail, renderRecommendations, renderSkills, renderStats } from './render.js';

const $ = selector => document.querySelector(selector);
const state = { skills: [], config: { enabled: [], disabled: [], reviewed: [] }, recommendations: [], filters: readStoredFilters(localStorage), lang: localStorage.getItem('sm.lang') || 'zh' };

const text = {
  zh: { allCategory: '全部分类', subtitle: '项目级 Skill 管理与推荐', install: '安装 GitHub Skill', installed: name => `已安装：${name}`, enabled: name => `已启用：${name}`, disabled: name => `已停用：${name}`, deleted: name => `已删除：${name}` },
  en: { allCategory: 'All categories', subtitle: 'Project-level Skill management and recommendations', install: 'Install GitHub Skill', installed: name => `Installed: ${name}`, enabled: name => `Enabled: ${name}`, disabled: name => `Disabled: ${name}`, deleted: name => `Deleted: ${name}` }
};

const showStatus = value => { $('#installStatus').textContent = value; };
const persistFilters = () => { state.filters = writeStoredFilters(localStorage, state.filters); };
const syncControls = () => {
  for (const [id, value] of Object.entries({ q: state.filters.q, category: state.filters.category, filter: state.filters.filter, source: state.filters.source, riskFilter: state.filters.risk })) $("#" + id).value = value;
};
const categories = () => [...new Set(state.skills.map(skill => skill.category).filter(Boolean))].sort();
const updateCategories = () => {
  const select = $('#category');
  select.innerHTML = `<option value="all">${text[state.lang].allCategory}</option>${categories().map(value => `<option value="${value}">${value}</option>`).join('')}`;
};
const refreshView = () => {
  syncControls();
  renderStats($('#stats'), state);
  const count = renderSkills($('#skills'), state, state.filters);
  $('#skillsTitle').textContent = `Skills · ${count}`;
  renderRecommendations($('#recs'), state.recommendations);
  const summary = filterSummary(state.filters, labels[state.lang]);
  $('#filterSummary').hidden = !hasActiveFilters(state.filters);
  $('#filterSummaryText').textContent = summary ? `当前筛选：${summary}` : '';
  $('#subtitle').textContent = text[state.lang].subtitle;
  $('#lang').textContent = state.lang === 'zh' ? 'EN' : '中文';
  $('#installButton').textContent = text[state.lang].install;
};
const load = async () => {
  $('#skills').innerHTML = '<p class="muted empty">加载中…</p>';
  try {
    const dashboard = await getDashboard();
    state.skills = dashboard.skills || [];
    state.config = { enabled: [], disabled: [], reviewed: [], ...(dashboard.config || {}) };
    state.recommendations = dashboard.recommendations || [];
    updateCategories();
    refreshView();
  } catch (error) {
    $('#skills').innerHTML = `<p class="error">加载失败：${error.message} <button id="retry">重试</button></p>`;
    $('#retry')?.addEventListener('click', load);
    $('#recs').innerHTML = '<p class="muted empty">暂无推荐</p>';
  }
};
const openDetail = async name => {
  const skill = state.skills.find(item => item.manifest.name === name);
  if (!skill) return;
  renderDetail($('#drawer'), skill, state.config, '加载中…');
  $('#drawer').setAttribute('aria-hidden', 'false');
  try { renderDetail($('#drawer'), skill, state.config, (await getSkill(name)).content); } catch (error) { $('#detailBody').textContent = `读取失败：${error.message}`; }
};
const closeDrawer = () => { $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); };
const refreshAfterAction = async () => { await load(); };
const action = async callback => { try { await callback(); } catch (error) { showStatus(`操作失败：${error.message}`); } };

for (const id of ['q', 'category', 'filter', 'source', 'riskFilter']) {
  $('#' + id).addEventListener(id === 'q' ? 'input' : 'change', event => {
    const key = id === 'riskFilter' ? 'risk' : id;
    state.filters[key] = event.target.value;
    persistFilters(); refreshView();
  });
}
$('#clearFilters').addEventListener('click', () => { state.filters = defaultFilters(); persistFilters(); refreshView(); });
$('#refresh').addEventListener('click', load);
$('#lang').addEventListener('click', () => { state.lang = state.lang === 'zh' ? 'en' : 'zh'; localStorage.setItem('sm.lang', state.lang); updateCategories(); refreshView(); });
$('#expandGroups').addEventListener('click', () => document.querySelectorAll('#skills details').forEach(item => item.open = true));
$('#collapseGroups').addEventListener('click', () => document.querySelectorAll('#skills details').forEach(item => item.open = false));
$('#toTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
$('#closeDrawer').addEventListener('click', closeDrawer);
$('#drawer').addEventListener('click', event => { if (event.target === $('#drawer')) closeDrawer(); });
$('#stats').addEventListener('click', event => { const value = event.target.closest('[data-filter-stat]')?.dataset.filterStat; if (!value) return; state.filters = { ...defaultFilters(), ...(value === 'project' || value === 'system-plugin' ? { source: value } : { filter: value }) }; persistFilters(); refreshView(); });
const handleAction = event => {
  const target = event.target.closest('[data-action]'); if (!target) return;
  const { action: name, name: skillName, on } = target.dataset;
  if (name === 'detail') return openDetail(skillName);
  if (name === 'toggle') return action(async () => { await toggleSkill(skillName, on === 'true'); showStatus(on === 'true' ? text[state.lang].enabled(skillName) : text[state.lang].disabled(skillName)); await refreshAfterAction(); });
  if (name === 'delete') return action(async () => { if (!window.confirm(`确定删除 ${skillName} 吗？此操作不可恢复。`)) return; await deleteSkill(skillName); showStatus(text[state.lang].deleted(skillName)); await refreshAfterAction(); });
  if (name === 'review') return action(async () => { await reviewSkill(skillName); showStatus(`已确认：${skillName}`); await refreshAfterAction(); await openDetail(skillName); });
};
$('#skills').addEventListener('click', handleAction);
$('#recs').addEventListener('click', handleAction);
$('#drawer').addEventListener('click', handleAction);
$('#installButton').addEventListener('click', () => action(async () => { const url = $('#githubUrl').value.trim(); if (!url) throw new Error('请先填写 GitHub 仓库地址'); const result = await installSkill(url); $('#githubUrl').value = ''; showStatus(text[state.lang].installed(result.installed.name)); await refreshAfterAction(); }));
$('#activity').addEventListener('click', () => action(async () => { const { entries } = await getActivity(); $('#detailName').textContent = '操作记录'; $('#detailMeta').textContent = ''; $('#detailDesc').textContent = ''; $('#detailBody').textContent = entries.length ? entries.map(item => `${new Date(item.at).toLocaleString()}  ${item.action}  ${item.name}`).join('\n') : '暂无操作记录'; $('#drawer').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false'); }));

load();

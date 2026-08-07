import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultFilters, filterSummary, hasActiveFilters, normalizeFilters, readStoredFilters, writeStoredFilters } from '../public/state.js';

const labels = {
  category: {},
  filter: { enabled: '已启用', available: '待启用' },
  source: { project: '当前项目', user: '用户安装', 'system-plugin': '系统/插件' },
  risk: { low: '低风险', review: '需确认' }
};

test('normalizes partial and malformed filters to safe defaults', () => {
  assert.deepEqual(normalizeFilters({ q: 'html', source: 'system-plugin' }), {
    q: 'html', category: 'all', filter: 'all', source: 'system-plugin', risk: 'all'
  });
  assert.deepEqual(normalizeFilters(null), defaultFilters());
});

test('summarizes active filters for the visible reset bar', () => {
  const filters = { q: 'html', category: 'all', filter: 'all', source: 'system-plugin', risk: 'all' };
  assert.equal(hasActiveFilters(filters), true);
  assert.equal(filterSummary(filters, labels), '搜索：html · 来源：系统/插件');
});

test('round-trips saved filters and ignores malformed storage', () => {
  const storage = new Map();
  const adapter = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
  writeStoredFilters(adapter, { q: 'ppt', source: 'user' });
  assert.deepEqual(readStoredFilters(adapter), { q: 'ppt', category: 'all', filter: 'all', source: 'user', risk: 'all' });
  storage.set('sm.filters', '{broken');
  assert.deepEqual(readStoredFilters(adapter), defaultFilters());
});

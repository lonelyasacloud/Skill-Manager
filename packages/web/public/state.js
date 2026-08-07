export const FILTER_STORAGE_KEY = 'sm.filters';

export const defaultFilters = () => ({
  q: '',
  category: 'all',
  filter: 'all',
  source: 'all',
  risk: 'all'
});

export const normalizeFilters = value => ({
  ...defaultFilters(),
  ...(value && typeof value === 'object' && !Array.isArray(value) ? value : {})
});

export const readStoredFilters = storage => {
  try {
    return normalizeFilters(JSON.parse(storage.getItem(FILTER_STORAGE_KEY) || '{}'));
  } catch {
    return defaultFilters();
  }
};

export const writeStoredFilters = (storage, filters) => {
  const normalized = normalizeFilters(filters);
  storage.setItem(FILTER_STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
};

export const hasActiveFilters = filters => Object.values(normalizeFilters(filters)).some(value => value && value !== 'all');

export const filterSummary = (filters, labels) => {
  const current = normalizeFilters(filters);
  const items = [];
  if (current.q) items.push(`搜索：${current.q}`);
  for (const key of ['category', 'filter', 'source', 'risk']) {
    if (current[key] !== 'all') items.push(`${({ category: '分类', filter: '状态', source: '来源', risk: '风险' })[key]}：${labels[key]?.[current[key]] || current[key]}`);
  }
  return items.join(' · ');
};

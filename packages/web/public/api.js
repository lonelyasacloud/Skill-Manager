const parseResponse = async response => {
  const text = await response.text();
  let body = {};
  try { body = text ? JSON.parse(text) : {}; } catch { body = { error: text || '服务返回了无法识别的内容' }; }
  if (!response.ok) throw new Error(body.error || '操作失败');
  return body;
};

const request = (path, options) => fetch(path, options).then(parseResponse);
const post = (path, payload) => request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });

export const getDashboard = () => Promise.all([request('/api/skills'), request('/api/recommendations')]).then(([dashboard, recommendations]) => ({ ...dashboard, recommendations }));
export const getSkill = name => request(`/api/skill/${encodeURIComponent(name)}`);
export const toggleSkill = (name, on) => post('/api/toggle', { name, on });
export const reviewSkill = name => post('/api/review', { name });
export const installSkill = url => post('/api/install', { url });
export const deleteSkill = name => post('/api/delete', { name });
export const getActivity = () => request('/api/activity');

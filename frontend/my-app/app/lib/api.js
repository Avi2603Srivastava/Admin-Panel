// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
// const RAW_API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
// const BASE = RAW_API.endsWith('/api') ? RAW_API : `${RAW_API.replace(/\/+$/, '')}/api`;
const RAW_API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
const BASE = RAW_API.endsWith('/api') ? RAW_API : `${RAW_API}/api`;

export const API_ORIGIN = BASE.replace(/\/api$/, '');

async function request(path, options = {}) {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('token')
      : null;

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const res = await fetch(`${BASE}${path}`, {
    cache: 'no-store',
    ...options,
    headers: {
      ...(!isFormData && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });

  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok || data.success === false) {
    const err = new Error(data.message || `Request failed: ${res.status}`);
    err.status = res.status;
    throw err;
  }

  return data;
}

function toQueryString(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '' && val !== 'all') {
      qs.set(key, String(val));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

// ── Auth & Profile ───────────────────────────────────────
export const getAuthProfile = async () => {
  const res = await request('/auth/me');
  return res.data || res.user;
};

export const updateAuthProfile = (data) =>
  request('/auth/profile', {
    method: 'PUT',
    body: data instanceof FormData ? data : JSON.stringify(data),
  });

export const changePassword = (data) =>
  request('/auth/change-password', { method: 'PUT', body: JSON.stringify(data) });

// ── Dashboard ────────────────────────────────────────────
export const getDashboardStats = async () => {
  const res = await request('/dashboard/stats');
  return res.data;
};

export const getDashboardRecent = async () => {
  const res = await request('/dashboard/recent');
  return res.data;
};

// ── Recent Activity / Activity Logs ──────────────────────
export const getRecentActivities = async (limit = 5, page = 1, params = {}) => {
  const qs = toQueryString({ limit, page, ...params });
  const res = await request(`/recent-activity${qs}`);
  return res;
};

export const deleteActivityLog = (id) =>
  request(`/recent-activity/${id}`, { method: 'DELETE' });

// ── News ────────────────────────────────────────────────
export const getNews = async () => {
  const res = await request('/news');
  return res.data;
};

export const getNewsById = (id) => request(`/news/${id}`);

export const createNews = (data) =>
  request('/news', { method: 'POST', body: JSON.stringify(data) });

export const updateNews = (id, data) =>
  request(`/news/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteNews = (id) =>
  request(`/news/${id}`, { method: 'DELETE' });

// ── Pages ────────────────────────────────────────────────
export const getPages = async () => {
  const res = await request('/pages');
  return res.data;
};

export const getPageById = (id) => request(`/pages/${id}`);
export const createPage = (data) =>
  request('/pages', { method: 'POST', body: JSON.stringify(data) });
export const updatePage = (id, data) =>
  request(`/pages/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deletePage = (id) => request(`/pages/${id}`, { method: 'DELETE' });

// ── Media Library (reuses /api/media & /api/attachments) ───
export const getMediaItems = (params = {}) =>
  request(`/media${toQueryString(params)}`);

export const getCmsMediaAssets = () =>
  request('/media/cms-assets');

export const uploadMediaFile = (formData) =>
  request('/media', { method: 'POST', body: formData });

export const uploadMediaBulk = (formData) =>
  request('/media/bulk', { method: 'POST', body: formData });

export const updateMediaItem = (id, data) =>
  request(`/media/${id}`, {
    method: 'PUT',
    body: data instanceof FormData ? data : JSON.stringify(data),
  });

export const toggleMediaItem = (id) =>
  request(`/media/${id}/toggle`, { method: 'PATCH' });

export const deleteMediaItem = (id) =>
  request(`/media/${id}`, { method: 'DELETE' });

// ── SEO Management ───────────────────────────────────────
export const getSeoOverview = () => request('/seo/overview');

export const updateGlobalSeo = (data) =>
  request('/seo/global', { method: 'PUT', body: JSON.stringify(data) });

export const updatePageSeo = (id, data) =>
  request(`/seo/page/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const updateNewsSeo = (id, data) =>
  request(`/seo/news/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const getSitemapPreview = () => request('/seo/sitemap-preview');

// ── Contact Management ───────────────────────────────────
export const getContacts = (params = {}) =>
  request(`/contacts${toQueryString(params)}`);

export const submitPublicContact = (data) =>
  request('/contacts', { method: 'POST', body: JSON.stringify(data) });

export const updateContactStatus = (id, data) =>
  request(`/contacts/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) });

export const replyToContact = (id, data) =>
  request(`/contacts/${id}/reply`, { method: 'POST', body: JSON.stringify(data) });

export const deleteContact = (id) =>
  request(`/contacts/${id}`, { method: 'DELETE' });

// ── Website Settings ─────────────────────────────────────
export const getWebsiteSettings = () => request('/settings');

export const updateWebsiteSettings = (data) =>
  request('/settings', { method: 'PUT', body: JSON.stringify(data) });

export const uploadWebsiteAsset = (formData) =>
  request('/settings/upload-asset', { method: 'POST', body: formData });

// ── Admin Management & RBAC ──────────────────────────────
export const getAdminRoles = () => request('/admins/roles');

export const getAdmins = (params = {}) =>
  request(`/admins${toQueryString(params)}`);

export const createAdminAccount = (data) =>
  request('/admins', { method: 'POST', body: JSON.stringify(data) });

export const updateAdminAccount = (id, data) =>
  request(`/admins/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const toggleAdminStatus = (id) =>
  request(`/admins/${id}/toggle`, { method: 'PATCH' });

export const resetAdminPassword = (id, newPassword) =>
  request(`/admins/${id}/reset-password`, {
    method: 'PUT',
    body: JSON.stringify({ newPassword }),
  });

export const deleteAdminAccount = (id) =>
  request(`/admins/${id}`, { method: 'DELETE' });

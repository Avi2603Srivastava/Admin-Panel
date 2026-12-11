import { fetchProtectedApi } from './storefrontApi';

/**
 * NOTE: GET /api/news and GET /api/news/:id are protected in backend/routes/news.js.
 * fetchProtectedApi only calls these endpoints when an authorized admin token is present.
 */
export async function getCmsNewsArticles(limit = 50) {
  const res = await fetchProtectedApi(`/news?isActive=true&limit=${limit}`);
  return {
    items: Array.isArray(res.data) ? res.data.filter((n) => n.isActive !== false) : [],
    requiresAuth: Boolean(res.requiresAuth),
  };
}

export async function getCmsNewsById(id) {
  const res = await fetchProtectedApi(`/news/${encodeURIComponent(id)}`);
  return {
    item: res.data && !Array.isArray(res.data) ? res.data : null,
    requiresAuth: Boolean(res.requiresAuth),
  };
}

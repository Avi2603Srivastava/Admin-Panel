import { fetchProtectedApi } from './storefrontApi';

/**
 * NOTE: GET /api/media (and /api/attachments) is protected in backend/routes/attachement.js.
 */
export async function getCmsDownloadableCatalogues(limit = 20) {
  const res = await fetchProtectedApi(`/media?resourceType=raw&isActive=true&limit=${limit}`);
  return {
    items: Array.isArray(res.data) ? res.data.filter((m) => m.isActive !== false) : [],
    requiresAuth: Boolean(res.requiresAuth),
  };
}

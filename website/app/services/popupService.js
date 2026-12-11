import { fetchProtectedApi } from './storefrontApi';

/**
 * NOTE: GET /api/popups is protected in backend/routes/popUp.js.
 */
export async function getCmsActivePopups() {
  const res = await fetchProtectedApi('/popups?isActive=true&isPublish=true&limit=10');
  const now = new Date();
  const items = Array.isArray(res.data)
    ? res.data
        .filter((p) => {
          if (!p || p.isActive === false || p.isPublish === false) return false;
          if (p.startDate && new Date(p.startDate) > now) return false;
          if (p.endDate && new Date(p.endDate) < now) return false;
          return true;
        })
        .sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
    : [];

  return {
    items,
    requiresAuth: Boolean(res.requiresAuth),
  };
}

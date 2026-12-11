import { fetchPublicApi } from './storefrontApi';

export async function getPublicSliders() {
  const res = await fetchPublicApi('/sliders?isActive=true&isPublish=true&limit=50');
  const items = Array.isArray(res.data) ? res.data : [];
  return items
    .filter((s) => s && s.isActive !== false && s.isPublish !== false)
    .sort((a, b) => (a.sequence ?? a.order ?? 0) - (b.sequence ?? b.order ?? 0));
}

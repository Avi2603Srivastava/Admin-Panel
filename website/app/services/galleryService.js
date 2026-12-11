import { fetchProtectedApi } from './storefrontApi';

/**
 * NOTE: GET /api/image-gallery and GET /api/video-gallery require `protect` + `media` permission.
 * fetchProtectedApi never makes unauthenticated calls to these protected endpoints.
 */
export async function getCmsImageGallery(limit = 50) {
  const res = await fetchProtectedApi(`/image-gallery?isActive=true&isPublish=true&limit=${limit}`);
  const items = Array.isArray(res.data)
    ? res.data
        .filter((img) => img.isActive !== false && img.isPublish !== false)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    : [];
  return {
    items,
    requiresAuth: Boolean(res.requiresAuth),
  };
}

export async function getCmsVideoGallery(limit = 50) {
  const res = await fetchProtectedApi(`/video-gallery?isActive=true&isPublish=true&limit=${limit}`);
  const items = Array.isArray(res.data)
    ? res.data
        .filter((vid) => vid.isActive !== false && vid.isPublish !== false)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    : [];
  return {
    items,
    requiresAuth: Boolean(res.requiresAuth),
  };
}

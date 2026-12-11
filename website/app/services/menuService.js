import { fetchPublicApi } from './storefrontApi';

/**
 * Recursively filter menu nodes so only active & published items appear on the public storefront.
 */
function filterPublishedMenuTree(nodes = []) {
  if (!Array.isArray(nodes)) return [];
  return nodes
    .filter((node) => node && node.isActive !== false && node.isPublish !== false)
    .sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
    .map((node) => ({
      ...node,
      children: filterPublishedMenuTree(node.children || []),
    }));
}

/**
 * Resolve a CMS Menu item into a valid Next.js storefront href.
 */
export function resolveMenuHref(node) {
  if (!node) return '/';
  const directLink = (node.link || '').trim();
  const customUrl = (node.customUrl || '').trim();

  if (directLink) {
    if (/^https?:\/\//i.test(directLink) || directLink.startsWith('/')) {
      return directLink;
    }
    return `/${directLink.replace(/^\/+/, '')}`;
  }

  if (!customUrl) return '/';
  const normalized = customUrl.replace(/^\/+/, '').toLowerCase();
  if (normalized === 'home') return '/';
  if (['about', 'about-us'].includes(normalized)) return '/about';
  if (['contact', 'contact-us'].includes(normalized)) return '/contact';
  if (['shop', 'collections', 'jewellery', 'products'].includes(normalized)) return '/shop';
  if (['gallery', 'image-gallery', 'video-gallery'].includes(normalized)) return '/gallery';
  if (['news', 'blog', 'journal'].includes(normalized)) return '/news';
  return `/pages/${encodeURIComponent(customUrl.replace(/^\/+/, ''))}`;
}

export async function getPublicMenuTree() {
  const res = await fetchPublicApi('/menu');
  return filterPublishedMenuTree(res.data || []);
}

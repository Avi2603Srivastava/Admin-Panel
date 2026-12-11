import { fetchPublicApi } from './storefrontApi';

function isPublicPage(page) {
  return page && page.isActive !== false && page.isPublish !== false;
}

export async function getPublishedPages({ limit = 100, search = '' } = {}) {
  const qs = new URLSearchParams({
    isActive: 'true',
    isPublish: 'true',
    limit: String(limit),
  });
  if (search && search.trim()) qs.set('search', search.trim());
  const res = await fetchPublicApi(`/pages?${qs.toString()}`);
  const items = Array.isArray(res.data) ? res.data : [];
  return items.filter(isPublicPage);
}

export async function getPageBySlugOrKeywords(slugCandidates = []) {
  const pages = await getPublishedPages({ limit: 100 });
  const normalized = slugCandidates.map((s) => String(s).toLowerCase().replace(/^\/+/, ''));
  const exact = pages.find((p) => {
    const slug = (p.customUrl || '').toLowerCase().replace(/^\/+/, '');
    return normalized.includes(slug);
  });
  if (exact) return { page: exact, allPages: pages };

  const headingMatch = pages.find((p) => {
    const heading = `${p.pageHeading || ''} ${p.pageTitle || ''}`.toLowerCase();
    return normalized.some((key) => heading.includes(key.replace(/-/g, ' ')));
  });
  return { page: headingMatch || null, allPages: pages };
}

export async function getPublicPageById(id) {
  const res = await fetchPublicApi(`/pages/${encodeURIComponent(id)}`);
  const page = res.data || null;
  return isPublicPage(page) ? page : null;
}

import { fetchPublicApi } from './storefrontApi';

export async function getPublicWebsiteSettings() {
  const res = await fetchPublicApi('/settings/public');
  return res.data || {};
}

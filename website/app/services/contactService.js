import { fetchPublicApi } from './storefrontApi';

export async function submitContactInquiry(payload) {
  return fetchPublicApi('/contacts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function subscribeNewsletter(email) {
  return fetchPublicApi('/contacts', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Newsletter Subscriber',
      email: String(email || '').trim().toLowerCase(),
      subject: 'Newsletter Subscription',
      message: 'Subscribed via Aurelia Atelier luxury storefront newsletter form.',
      source: 'newsletter',
    }),
  });
}

const RAW_API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api')
  .trim()
  .replace(/\/+$/, '');

export const API_BASE = RAW_API.endsWith('/api') ? RAW_API : `${RAW_API}/api`;
export const API_ORIGIN = API_BASE.replace(/\/api$/, '');
export const ADMIN_URL = (process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3000')
  .trim()
  .replace(/\/+$/, '');

export function resolveAdminHref(path = '/Dashboard') {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${ADMIN_URL}${clean}`;
}

export function getStoredToken() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem('token');
  } catch {
    return null;
  }
}

export function resolveMediaUrl(url = '') {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;
  return `${API_ORIGIN}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

export function isCloudinaryUrl(url = '') {
  return /^https:\/\/res\.cloudinary\.com\//i.test(String(url || '').trim());
}

/**
 * Lightweight client/SSR-safe HTML sanitizer for rendering CMS rich-text fields.
 * Strips script/iframe/object/embed/form tags, inline event handlers, and javascript: URLs.
 */
export function sanitizeCmsHtml(rawHtml = '') {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  return rawHtml
    .replace(/<(script|iframe|object|embed|form|style|link|meta)[\s\S]*?>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|iframe|object|embed|form|input|button|textarea|select|link|meta)[^>]*\/?>/gi, '')
    .replace(/\son\w+\s*=\s*(['"])[\s\S]*?\1/gi, '')
    .replace(/\son\w+\s*=\s*[^\s>]+/gi, '')
    .replace(/(href|src)\s*=\s*(['"])\s*javascript:[\s\S]*?\2/gi, '$1=$2#$2');
}

export function stripHtml(html = '') {
  if (!html || typeof html !== 'string') return '';
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Fetch a PUBLIC CMS endpoint cleanly with graceful fallback.
 */
export async function fetchPublicApi(path, options = {}) {
  const { headers = {}, method = 'GET', body, revalidate } = options;
  const fetchOptions = {
    method,
    headers: {
      ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...(body ? { body } : {}),
    ...(typeof revalidate === 'number'
      ? { next: { revalidate } }
      : { cache: 'no-store' }),
  };

  const res = await fetch(`${API_BASE}${path}`, fetchOptions);
  let json = {};
  try {
    json = await res.json();
  } catch {
    json = {};
  }

  if (!res.ok || json.success === false) {
    const err = new Error(json.message || `API request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  return json;
}

/**
 * Fetch a PROTECTED CMS endpoint ONLY when an authorized admin token exists in the browser.
 * Never fires unauthenticated requests to protected endpoints.
 */
export async function fetchProtectedApi(path) {
  const token = getStoredToken();
  if (!token) {
    return {
      success: false,
      requiresAuth: true,
      data: [],
    };
  }

  const res = await fetch(`${API_BASE}${path}`, {
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  let json = {};
  try {
    json = await res.json();
  } catch {
    json = {};
  }

  if (res.status === 401 || res.status === 403) {
    return {
      success: false,
      requiresAuth: true,
      status: res.status,
      message: json.message || 'Authorization required',
      data: [],
    };
  }

  if (!res.ok || json.success === false) {
    const err = new Error(json.message || `API request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  return { ...json, requiresAuth: false };
}

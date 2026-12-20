const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

let memoryCsrf = '';

export function setCsrfToken(token: string) {
  memoryCsrf = token;
}

function getCsrf(): string {
  if (memoryCsrf) return memoryCsrf;
  const m = document.cookie.match(/(?:^|;\s*)gw_csrf=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers);

  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = getCsrf();
    if (csrf) headers.set('X-CSRF-Token', csrf);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || 'Request failed. Please try again.');
  }
  if (typeof data?.csrfToken === 'string') {
    setCsrfToken(data.csrfToken);
  }
  return data as T;
}

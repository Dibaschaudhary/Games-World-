const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const CSRF_STORAGE_KEY = 'gamesworld-admin-csrf';

let csrfToken = '';
try {
  csrfToken = window.sessionStorage.getItem(CSRF_STORAGE_KEY) ?? '';
} catch {
  csrfToken = '';
}

export function setCsrfToken(token: string) {
  csrfToken = token;
  try {
    if (token) window.sessionStorage.setItem(CSRF_STORAGE_KEY, token);
    else window.sessionStorage.removeItem(CSRF_STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getCookieCsrf(): string {
  try {
    const match = document.cookie.match(/(?:^|;\s*)gw_csrf=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
  } catch {
    return '';
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const headers = new Headers(options.headers);

  if (!(options.body instanceof FormData) && !headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (method !== 'GET' && method !== 'HEAD') {
    const token = csrfToken || getCookieCsrf();
    if (token) headers.set('X-CSRF-Token', token);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: { message?: string } | string; message?: string };
      if (typeof data.error === 'string') message = data.error;
      else if (data.error?.message) message = data.error.message;
      else if (data.message) message = data.message;
    } catch {
      // Keep fallback message
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

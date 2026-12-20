const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

let memoryCsrfToken = '';

export function setCsrfToken(token: string) {
  memoryCsrfToken = token;
}

function readCsrfCookie(): string {
  if (memoryCsrfToken) return memoryCsrfToken;
  const match = document.cookie.match(/(?:^|;\s*)gw_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, message: string, code = 'API_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers);

  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = readCsrfCookie();
    if (csrf) headers.set('X-CSRF-Token', csrf);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 204) {
    return undefined as T;
  }

  if (!(res.headers.get("content-type") || "").includes("json")) throw new ApiError(503, "API not available", "API_UNAVAILABLE");
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errObj = payload?.error;
    throw new ApiError(res.status, errObj?.message || 'Request failed. Please try again.', errObj?.code);
  }

  if (typeof payload?.csrfToken === 'string') {
    setCsrfToken(payload.csrfToken);
  }

  return payload as T;
}

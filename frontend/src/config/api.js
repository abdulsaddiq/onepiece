const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || "").trim();

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");
export const API_PREFIX = `${API_BASE_URL}/api`;

export function buildApiUrl(path = "") {
  if (!path) return API_BASE_URL;
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export function buildAuthAssetUrl(path = "") {
  return buildApiUrl(path);
}

export async function authFetch(path, options = {}) {
  const { headers, ...restOptions } = options;
  const response = await fetch(buildApiUrl(path), {
    ...restOptions,
    headers,
  });
  return response;
}

export async function apiFetch(path, options = {}) {
  const { headers, ...restOptions } = options;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const reqHeaders = {
    "Content-Type": "application/json",
    ...headers,
  };
  const response = await fetch(`${API_PREFIX}${normalizedPath}`, {
    ...restOptions,
    headers: reqHeaders,
  });
  if (!response.ok) {
    const raw = await response.text();
    let detail = raw;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.detail) detail = parsed.detail;
    } catch {
      // keep raw text
    }
    throw new Error(detail || `Request failed (${response.status})`);
  }
  return response.json();
}

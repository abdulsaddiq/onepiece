const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || "").trim();

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");
export const API_PREFIX = `${API_BASE_URL}/api`;

const TOKEN_KEY = "grand-line-auth-token";
const USER_KEY = "grand-line-auth-user";

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = typeof fn === "function" ? fn : null;
}

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(token, user) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // ignore storage quota errors
  }
}

export function clearAuthSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore
  }
}

export function buildApiUrl(path = "") {
  if (!path) return API_BASE_URL;
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export function buildAuthAssetUrl(path = "") {
  const base = buildApiUrl(path);
  const token = getAuthToken();
  if (!token || !base) return base;
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}token=${encodeURIComponent(token)}`;
}

export async function authFetch(path, options = {}) {
  const { headers, skipUnauthorizedCallback = false, ...restOptions } = options;
  const token = getAuthToken();
  const reqHeaders = { ...headers };
  if (token) {
    reqHeaders.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(buildApiUrl(path), {
    ...restOptions,
    headers: reqHeaders,
  });
  if (response.status === 401 && !skipUnauthorizedCallback && unauthorizedHandler) {
    clearAuthSession();
    unauthorizedHandler();
  }
  return response;
}

export async function apiFetch(path, options = {}) {
  const { headers, skipUnauthorizedCallback = false, ...restOptions } = options;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const token = getAuthToken();
  const reqHeaders = {
    "Content-Type": "application/json",
    ...headers,
  };
  if (token) {
    reqHeaders.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${API_PREFIX}${normalizedPath}`, {
    ...restOptions,
    headers: reqHeaders,
  });
  if (response.status === 401 && !skipUnauthorizedCallback && unauthorizedHandler) {
    clearAuthSession();
    unauthorizedHandler();
  }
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

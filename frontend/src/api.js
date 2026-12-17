export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const PLACEHOLDER_IMAGE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'><rect width='400' height='300' fill='%23F4ECE6'/><circle cx='200' cy='135' r='28' fill='%23F3D5DE' stroke='%23C27D89' stroke-width='1.5'/><text x='200' y='195' font-family='Georgia,serif' font-size='16' fill='%236E5A60' text-anchor='middle'>Maison P%C3%A9tale</text></svg>";

let onUnauthorizedCallback = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorizedCallback = fn;
}

export function getImageUrl(img) {
  if (!img) return PLACEHOLDER_IMAGE;
  return img.startsWith('http') || img.startsWith('data:') ? img : `${API_URL}${img}`;
}

/**
 * Centralized fetch wrapper:
 * - Prepends API_URL
 * - Attaches Bearer token if present
 * - Parses JSON responses and throws structured errors ({ message, fields, status })
 * - Triggers logout + redirect on 401/403 token errors
 */
export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('token');
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {})
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers
    });
  } catch {
    throw new Error(`Cannot connect to server at ${API_URL}. Make sure the backend is running.`);
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const message = data?.error || `Request failed (${response.status})`;
    const isAuthFailure =
      response.status === 401 ||
      (response.status === 403 && message.toLowerCase().includes('token'));

    if (isAuthFailure && onUnauthorizedCallback && !options.skipAuthRedirect) {
      onUnauthorizedCallback();
    }

    const err = new Error(message);
    err.status = response.status;
    err.fields = data?.fields || {};
    throw err;
  }

  return data;
}

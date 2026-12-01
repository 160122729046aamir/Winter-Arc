// Tiny fetch wrapper for the app's own /api routes (same origin, session cookie).

export class ApiError extends Error {
  constructor(status, message, data) {
    super(message);
    this.status = status; // 0 = network error / offline
    this.data = data;
  }
}

export async function api(path, { method = 'GET', body, keepalive = false } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      keepalive,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your internet connection.", null);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // non-JSON (e.g. an HTML page when the API isn't running)
  }
  if (!res.ok) {
    throw new ApiError(res.status, data?.error || `Request failed (${res.status}).`, data);
  }
  if (data === null) {
    throw new ApiError(502, 'The server sent an unexpected response.', null);
  }
  return data;
}

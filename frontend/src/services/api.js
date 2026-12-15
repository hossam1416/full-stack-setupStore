const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const TOKEN_KEY = "token";

export const tokenStorage = {
  get: () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY)),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// set by AuthContext, because we can't change React state here
let onSessionEnd = null;
export const setSessionEndHandler = (handler) => {
  onSessionEnd = handler;
};

// all the requests go through here
// with FormData the browser sets the header by itself
export async function apiRequest(endpoint, options = {}) {
  const token = tokenStorage.get();
  const isFile = options.body instanceof FormData;

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(!isFile && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Server error (${response.status})`);
  }

  // the token expired or the password changed
  if (response.status === 401 && token) {
    tokenStorage.clear();
    onSessionEnd?.(data.message);
  }

  if (!response.ok) {
    const error = new Error(data.message || "Something went wrong");
    error.status = response.status;
    throw error;
  }

  return data;
}

export const api = {
  get: (endpoint) => apiRequest(endpoint),
  post: (endpoint, body) =>
    apiRequest(endpoint, { method: "POST", body: JSON.stringify(body ?? {}) }),
  put: (endpoint, body) =>
    apiRequest(endpoint, { method: "PUT", body: JSON.stringify(body ?? {}) }),
  delete: (endpoint) => apiRequest(endpoint, { method: "DELETE" }),
};

// { limit: 4, sort: "name" } to "?limit=4&sort=name"
export function toQuery(params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== ""),
  ).toString();
  return query ? `?${query}` : "";
}

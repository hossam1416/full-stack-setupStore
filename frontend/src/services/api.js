const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const TOKEN_KEY = "token";

// The login token lives in localStorage. These helpers are the only place that touches it.
export const tokenStorage = {
  get: () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY)),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// Called with the server's message when the saved token stops working (set by AuthContext,
// because this file has no access to React state)
let onSessionEnd = null;
export const setSessionEndHandler = (handler) => {
  onSessionEnd = handler;
};

// Every request to the backend goes through here:
// - adds the JSON header and the "Authorization: Bearer <token>" header
// - throws an Error with the backend's { message } when the request fails
// A FormData body (file upload) gets no JSON header: the browser sets the right one itself.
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

  // A saved token the server refuses (expired, or the password was changed on another
  // device): forget it and tell AuthContext, which logs the user out. Requests without a
  // token (a wrong password on the login page) are not a session ending.
  if (response.status === 401 && token) {
    tokenStorage.clear();
    onSessionEnd?.(data.message);
  }

  if (!response.ok) {
    const error = new Error(data.message || "Something went wrong");
    error.status = response.status; // lets callers react to 401, 404...
    throw error;
  }

  return data;
}

// Small shortcuts so services read like: api.post("/auth/login", { email, password })
export const api = {
  get: (endpoint) => apiRequest(endpoint),
  post: (endpoint, body) =>
    apiRequest(endpoint, { method: "POST", body: JSON.stringify(body ?? {}) }),
  put: (endpoint, body) =>
    apiRequest(endpoint, { method: "PUT", body: JSON.stringify(body ?? {}) }),
  delete: (endpoint) => apiRequest(endpoint, { method: "DELETE" }),
};

// Turns { sort: "best_selling", limit: 4, brand: undefined } into "?sort=best_selling&limit=4"
export function toQuery(params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== ""),
  ).toString();
  return query ? `?${query}` : "";
}

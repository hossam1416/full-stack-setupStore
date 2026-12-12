"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { setSessionEndHandler, tokenStorage } from "@/services/api";
import { authService } from "@/services/authService";

const AuthContext = createContext(null);

// What the store saves in the browser for the logged-in user. Cleared on logout, so the
// next person on the same computer doesn't see them:
//   deliveryDetails  checkout/page.js        (name, phone, address)
//   builderAnswers   builder/recommend/page.js
//   builderDraft     builder/_components/draft.js
//   compare          context/CompareContext.js
const USER_DATA_KEYS = ["deliveryDetails", "builderAnswers", "builderDraft", "compare"];

function clearUserData() {
  tokenStorage.clear();
  try {
    USER_DATA_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // storage blocked (private mode...): nothing was saved anyway
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true until we know whether a saved token is still valid
  const [loading, setLoading] = useState(true);
  // Why the user was logged out without asking ("Your session has expired..."),
  // shown on the login page they are sent to
  const [notice, setNotice] = useState("");

  useEffect(() => {
    // Any request answered 401 with a saved token ends the session: back to logged out.
    // The pages under RequireAuth then send the user to /login?next=<this page>.
    // The saved build, address... stay: it's the same person, they'll log in again.
    setSessionEndHandler((message) => {
      setUser(null);
      setNotice(message);
    });

    // On page load: if a token is saved, ask the backend who it belongs to.
    // A refused token is already cleared by the handler above; any other failure (server
    // down...) keeps it, so the next visit can try again.
    const restore = tokenStorage.get()
      ? authService
          .getMe()
          .then(setUser)
          .catch(() => {})
      : Promise.resolve(); // no token: nothing to restore

    restore.finally(() => setLoading(false));
    return () => setSessionEndHandler(null);
  }, []);

  // Login and register answer with the same shape: user fields + token.
  function startSession({ token, ...userData }) {
    tokenStorage.set(token);
    setUser(userData);
    setNotice("");
  }

  async function login(email, password) {
    startSession(await authService.login(email, password));
  }

  async function register(username, email, password) {
    startSession(await authService.register(username, email, password));
  }

  function logout() {
    clearUserData();
    setUser(null);
    setNotice(""); // logging out on purpose needs no explanation
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, notice, login, register, logout, updateUser: setUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

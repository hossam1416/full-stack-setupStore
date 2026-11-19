"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { tokenStorage } from "@/services/api";
import { authService } from "@/services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true until we know whether a saved token is still valid
  const [loading, setLoading] = useState(true);

  // On page load: if a token is saved, ask the backend who it belongs to.
  useEffect(() => {
    const restore = tokenStorage.get()
      ? authService
          .getMe()
          .then(setUser)
          .catch(() => tokenStorage.clear()) // expired or invalid token
      : Promise.resolve(); // no token: nothing to restore

    restore.finally(() => setLoading(false));
  }, []);

  // Login and register answer with the same shape: user fields + token.
  function startSession({ token, ...userData }) {
    tokenStorage.set(token);
    setUser(userData);
  }

  async function login(email, password) {
    startSession(await authService.login(email, password));
  }

  async function register(username, email, password) {
    startSession(await authService.register(username, email, password));
  }

  function logout() {
    tokenStorage.clear();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser: setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

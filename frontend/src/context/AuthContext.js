"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { setSessionEndHandler, tokenStorage } from "@/services/api";
import { authService } from "@/services/authService";

const AuthContext = createContext(null);

// removed from the browser on logout
const USER_DATA_KEYS = ["deliveryDetails", "builderAnswers", "builderDraft", "compare"];

function clearUserData() {
  tokenStorage.clear();
  try {
    USER_DATA_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // localStorage can be blocked
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // why the user was logged out, shown on the login page
  const [notice, setNotice] = useState("");

  useEffect(() => {
    // any 401 logs the user out
    setSessionEndHandler((message) => {
      setUser(null);
      setNotice(message);
    });

    // check the saved token when the page opens
    const restore = tokenStorage.get()
      ? authService
          .getMe()
          .then(setUser)
          .catch(() => {})
      : Promise.resolve();

    restore.finally(() => setLoading(false));
    return () => setSessionEndHandler(null);
  }, []);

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
    setNotice("");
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

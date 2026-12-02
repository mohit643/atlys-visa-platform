"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  clearAccessToken,
  getAccessToken,
  getCurrentUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  registerUser as registerWithApi
} from "../lib/api";

const AuthContext = createContext(null);

function normalizeUser(user) {
  if (!user) return null;
  const name = user.name || "";
  return {
    ...user,
    id: String(user._id || user.id || ""),
    avatar: user.avatar || name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const expireSession = () => setUser(null);
    window.addEventListener("visa-auth-expired", expireSession);
    async function restoreSession() {
      try {
        if (!getAccessToken()) await refreshAccessToken();
        const currentUser = await getCurrentUser();
        if (active) setUser(normalizeUser(currentUser));
      } catch (error) {
        clearAccessToken();
        if (error.status !== 401) console.error("Could not restore the signed-in session.", error);
        if (active) setUser(null);
      } finally {
        if (active) setReady(true);
      }
    }
    restoreSession();
    return () => {
      active = false;
      window.removeEventListener("visa-auth-expired", expireSession);
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const account = await loginUser({ email, password });
    const normalized = normalizeUser(account);
    setUser(normalized);
    return normalized;
  }, []);

  const register = useCallback(async (details) => {
    const account = await registerWithApi(details);
    const normalized = normalizeUser(account);
    setUser(normalized);
    return normalized;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      clearAccessToken();
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({
    user,
    ready,
    login,
    register,
    logout,
    role: user?.role || "GUEST"
  }), [user, ready, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

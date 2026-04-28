import { createContext, useContext, useMemo, useState } from "react";
import { getAuthToken, postJSON, setAuthToken } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getAuthToken());
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("auth_user");
    return raw ? JSON.parse(raw) : null;
  });

  const applySession = (session) => {
    setAuthToken(session.token);
    setToken(session.token);
    setUser(session.user);
    localStorage.setItem("auth_user", JSON.stringify(session.user));
  };

  const login = async (email, password) => {
    const session = await postJSON("/auth/login", { email, password });
    applySession(session);
  };

  const signup = async (name, email, password) => {
    const session = await postJSON("/auth/signup", { name, email, password });
    applySession(session);
  };

  const logout = () => {
    setAuthToken("");
    setToken("");
    setUser(null);
    localStorage.removeItem("auth_user");
  };

  const value = useMemo(
    () => ({ token, user, isAuthenticated: Boolean(token), login, signup, logout }),
    [token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

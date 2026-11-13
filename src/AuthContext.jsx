import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    api
      .get("/me")
      .then((d) => setUser(d.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener("ws-logout", onLogout);
    return () => window.removeEventListener("ws-logout", onLogout);
  }, []);

  const authenticate = useCallback(async (path, body) => {
    const d = await api.post(path, body);
    setToken(d.token);
    setUser(d.user);
  }, []);

  const login = (email, password) => authenticate("/auth/login", { email, password });
  const signup = (name, email, password) => authenticate("/auth/signup", { name, email, password });
  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

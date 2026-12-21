import { createContext, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "./api";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());

  useEffect(() => {
    if (getToken()) api.get("/auth/me").then(setUser).catch(() => setToken(null)).finally(() => setReady(true));
    const onLogout = () => setUser(null);
    window.addEventListener("sp-logout", onLogout);
    return () => window.removeEventListener("sp-logout", onLogout);
  }, []);

  const login = async (email, password) => {
    const { access_token } = await api.login(email, password);
    setToken(access_token);
    setUser(await api.get("/auth/me"));
  };
  const register = async (data) => {
    await api.post("/auth/register", data);
    await login(data.email, data.password);
  };
  const logout = () => { setToken(null); setUser(null); };

  return <AuthCtx.Provider value={{ user, ready, login, register, logout }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);

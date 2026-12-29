import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api';

const Ctx = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [ready, setReady] = useState(false);

  const load = async () => {
    if (!getToken()) { setReady(true); return; }
    try { const d = await api('/auth/me'); setUser(d.user); setCompany(d.company); }
    catch (e) { if (e.status === 401 || e.status === 403) { setToken(null); setUser(null); } }
    setReady(true);
  };
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const expire = () => { setToken(null); setUser(null); setCompany(null); };
    window.addEventListener('session-expired', expire);
    return () => window.removeEventListener('session-expired', expire);
  }, []);

  const login = async (email, password) => { const d = await api('/auth/login', { method: 'POST', body: { email, password } }); setToken(d.token); await load(); return d.user; };
  const register = async (body) => { const d = await api('/auth/register', { method: 'POST', body }); setToken(d.token); await load(); return d.user; };
  const logout = () => { setToken(null); setUser(null); setCompany(null); };

  return <Ctx.Provider value={{ user, company, ready, login, register, logout, reload: load }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);

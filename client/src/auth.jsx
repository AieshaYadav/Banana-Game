// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On first load, ask the server who we are (the cookie decides).
  useEffect(() => {
    api.me().then((d) => setUser(d.user)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  const value = useMemo(() => ({
    user,
    setUser,
    loading,
    login: async (body) => setUser((await api.login(body)).user),
    register: async (body) => setUser((await api.register(body)).user),
    logout: async () => { await api.logout().catch(() => {}); setUser(null); },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

// status: 'loading' | 'authed' | 'guest' | 'error' (server unreachable)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  const checkSession = useCallback(async () => {
    setStatus('loading');
    try {
      const res = await api('/api/auth/me');
      setUser(res.user);
      setStatus('authed');
    } catch (err) {
      setUser(null);
      if (err.status === 401) {
        setStatus('guest');
      } else {
        setError(err.message);
        setStatus('error');
      }
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = useCallback(async (email, password) => {
    const res = await api('/api/auth/login', { method: 'POST', body: { email, password } });
    setUser(res.user);
    setStatus('authed');
    return res.user;
  }, []);

  const signup = useCallback(async (name, email, password) => {
    const res = await api('/api/auth/signup', { method: 'POST', body: { name, email, password } });
    setUser(res.user);
    setStatus('authed');
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout', { method: 'POST', body: {} });
    } catch {
      // even if the server is unreachable, forget the user locally
    }
    setUser(null);
    setStatus('guest');
  }, []);

  /** Called when the server says the session is no longer valid. */
  const sessionExpired = useCallback(() => {
    setUser(null);
    setStatus('guest');
  }, []);

  const value = useMemo(
    () => ({ user, status, error, login, signup, logout, sessionExpired, retry: checkSession }),
    [user, status, error, login, signup, logout, sessionExpired, checkSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

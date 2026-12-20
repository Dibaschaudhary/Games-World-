import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest, setCsrfToken } from '../api/client';
import type { DevUser } from '../types';

interface AuthCtx {
  user: DevUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    email: string;
    username: string;
    studioName: string;
    password: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DevUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      const res = await apiRequest<{ user: DevUser }>('/api/auth/me');
      setUser(res.user.role === 'DEVELOPER' || res.user.role === 'ADMIN' ? res.user : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await apiRequest<{ user: DevUser; csrfToken: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.user.role !== 'DEVELOPER' && res.user.role !== 'ADMIN') {
      await apiRequest('/api/auth/logout', { method: 'POST' });
      throw new Error('This account is a Player account. Register a Developer account to publish games.');
    }
    setCsrfToken(res.csrfToken);
    setUser(res.user);
  };

  const register = async (payload: {
    email: string;
    username: string;
    studioName: string;
    password: string;
  }) => {
    const res = await apiRequest<{ user: DevUser; csrfToken: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ ...payload, role: 'DEVELOPER' }),
    });
    setCsrfToken(res.csrfToken);
    setUser(res.user);
  };

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      setCsrfToken('');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest, setCsrfToken } from '../api/client';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: { email: string; username: string; password: string }) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/me');
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshUser();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await apiRequest<{ user: UserProfile; csrfToken: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setCsrfToken(res.csrfToken);
    setUser(res.user);
  };

  const register = async (payload: { email: string; username: string; password: string }) => {
    const res = await apiRequest<{ user: UserProfile; csrfToken: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ ...payload, role: 'PLAYER' }),
    });
    setCsrfToken(res.csrfToken);
    setUser(res.user);
  };

  const loginWithGoogle = async (idToken: string) => {
    const res = await apiRequest<{ user: UserProfile; csrfToken: string }>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken, role: 'PLAYER' }),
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
    <AuthContext.Provider value={{ user, loading, login, register, loginWithGoogle, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

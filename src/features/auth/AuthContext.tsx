import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import type { AuthSession, PublicUser } from '../../types';
import { apiFetch, getStoredSession, saveStoredSession, setUnauthorizedHandler } from '../../api/client';

interface AuthValue {
  user: PublicUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

// ไม่เชื่อ session ที่หมดอายุแล้วใน localStorage
function loadValidSession(): AuthSession | null {
  const session = getStoredSession();
  if (session && session.expiresAt > Date.now()) return session;
  saveStoredSession(null);
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(() => loadValidSession()?.user ?? null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const clearSession = () => {
    saveStoredSession(null);
    queryClient.clear();
    setUser(null);
    navigate('/login');
  };

  // API ตอบ 401 ที่ไหนก็ตาม จะมาจบที่นี่จุดเดียว
  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  });

  const login = async (email: string, password: string) => {
    const session = await apiFetch<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    saveStoredSession(session);
    setUser(session.user);
  };

  return <AuthContext.Provider value={{ user, login, logout: clearSession }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth ต้องใช้ภายใน AuthProvider');
  return ctx;
}
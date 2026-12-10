import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { AuthState } from '../types';

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE = 'http://localhost:3001/api/auth';

const ROLE_LABELS: Record<string, string> = {
  owner: 'Владелец',
  director: 'Директор',
  teacher: 'Учитель',
  student: 'Ученик',
  parent: 'Родитель',
  accountant: 'Бухгалтер',
  admin: 'Админ',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
  });

  const refreshUser = async () => {
    try {
      const token = localStorage.getItem('schoolapp_token');
      if (!token) {
        setState({ user: null, isAuthenticated: false, isLoading: false });
        return;
      }
      const res = await fetch(`${API_BASE}/me`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setState({ user: data.user, isAuthenticated: true, isLoading: false });
      } else {
        localStorage.removeItem('schoolapp_token');
        setState({ user: null, isAuthenticated: false, isLoading: false });
      }
    } catch {
      // Если сервер временно недоступен, оставляем пользователя авторизованным (токен в localStorage)
      const token = localStorage.getItem('schoolapp_token');
      if (token) {
        setState({ user: null, isAuthenticated: true, isLoading: false });
      } else {
        setState({ user: null, isAuthenticated: false, isLoading: false });
      }
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string) => {
    setState(prev => ({ ...prev, isLoading: true }));

    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Ошибка входа');
      }

      localStorage.setItem('schoolapp_token', data.access_token);
      setState({ user: data.user, isAuthenticated: true, isLoading: false });
    } catch (err) {
      setState({ user: null, isAuthenticated: false, isLoading: false });
      throw err;
    }
  };

  const logout = async () => {
    try {
      await fetch(`${API_BASE}/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // Ignore logout errors
    } finally {
      setState({ user: null, isAuthenticated: false, isLoading: false });
    }
  };

  return (
    <AuthContext.Provider value={{ ...state, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}

export { ROLE_LABELS };
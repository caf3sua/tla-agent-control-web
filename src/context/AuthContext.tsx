import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, familyApi, getStoredToken, setStoredToken } from '../api/client';
import type { Family, User } from '../types';

interface AuthContextValue {
  user: User | null;
  family: Family | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (payload: { username: string; password: string; full_name: string; email?: string }) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  logout: () => void;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setFamily(null);
      setLoading(false);
      return;
    }
    try {
      const me = await authApi.me();
      setUser(me);
      if (me.has_family) {
        const fam = await familyApi.getCurrent();
        setFamily(fam);
      } else {
        setFamily(null);
      }
    } catch {
      setStoredToken(null);
      setUser(null);
      setFamily(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const handleAuthSuccess = async (accessToken: string, loggedUser: User) => {
    setStoredToken(accessToken);
    setUser(loggedUser);
    if (loggedUser.has_family) {
      const fam = await familyApi.getCurrent();
      setFamily(fam);
    } else {
      setFamily(null);
    }
  };

  const login = async (username: string, password: string) => {
    const res = await authApi.login(username, password);
    await handleAuthSuccess(res.access_token, res.user);
  };

  const register = async (payload: { username: string; password: string; full_name: string; email?: string }) => {
    const res = await authApi.register(payload);
    await handleAuthSuccess(res.access_token, res.user);
  };

  const loginWithGoogle = async (idToken: string) => {
    const res = await authApi.googleLogin(idToken);
    await handleAuthSuccess(res.access_token, res.user);
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setFamily(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        family,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  authApi,
  familyApi,
  getStoredFamilyId,
  getStoredToken,
  setStoredFamilyId,
  setStoredToken,
} from '../api/client';
import type { Family, User } from '../types';

interface AuthContextValue {
  user: User | null;
  family: Family | null;
  families: Family[];
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (payload: { username: string; password: string; full_name: string; email?: string }) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  logout: () => void;
  refreshSession: () => Promise<void>;
  selectFamily: (familyId: string) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [families, setFamilies] = useState<Family[]>([]);
  const [family, setFamily] = useState<Family | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const syncFamiliesForUser = useCallback(async () => {
    const list = await familyApi.list();
    setFamilies(list);

    const savedId = getStoredFamilyId();
    const chosen = list.find((f) => f.id === savedId) || list[0] || null;
    setFamily(chosen);
    setStoredFamilyId(chosen ? chosen.id : null);
  }, []);

  const refreshSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setFamilies([]);
      setFamily(null);
      setLoading(false);
      return;
    }
    try {
      const me = await authApi.me();
      setUser(me);
      await syncFamiliesForUser();
    } catch {
      setStoredToken(null);
      setStoredFamilyId(null);
      setUser(null);
      setFamilies([]);
      setFamily(null);
    } finally {
      setLoading(false);
    }
  }, [syncFamiliesForUser]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const selectFamily = useCallback(
    (familyId: string) => {
      const target = families.find((f) => f.id === familyId);
      if (target) {
        setStoredFamilyId(target.id);
        setFamily(target);
      }
    },
    [families]
  );

  const handleAuthSuccess = async (accessToken: string, loggedUser: User) => {
    setStoredToken(accessToken);
    setUser(loggedUser);
    await syncFamiliesForUser();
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
    setStoredFamilyId(null);
    setUser(null);
    setFamilies([]);
    setFamily(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        family,
        families,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
        refreshSession,
        selectFamily,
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

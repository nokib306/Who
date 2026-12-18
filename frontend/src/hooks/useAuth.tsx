import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setCsrfToken } from '../services/api';
import { signOutFirebase } from '../lib/firebase';
import type { AuthUser } from '../types';

interface MeResponse {
  authenticated: boolean;
  user: AuthUser | null;
  csrfToken: string | null;
  adminBootstrapRequired: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  adminBootstrapRequired: boolean;
  refreshAuth: () => Promise<void>;
  setAuthUser: (user: AuthUser | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminBootstrapRequired, setAdminBootstrapRequired] = useState(false);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await apiRequest<MeResponse>('/api/auth/me');
      setCsrfToken(data.csrfToken);
      setUser(data.user);
      setAdminBootstrapRequired(Boolean(data.adminBootstrapRequired));
    } catch {
      setCsrfToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear client state even if session already expired
    } finally {
      await signOutFirebase();
      setCsrfToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        adminBootstrapRequired,
        refreshAuth,
        setAuthUser: setUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

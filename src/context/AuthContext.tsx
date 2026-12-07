import React, { createContext, useCallback, useContext, useState } from 'react';
import { api, setAuthToken } from '../services/api';
import { Beneficiary, Consent, UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  beneficiary: Beneficiary | null;
  consents: Consent[];
  loading: boolean;
  login: (identifier: string, password: string) => Promise<UserProfile>;
  register: (payload: Record<string, unknown>) => Promise<UserProfile>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [beneficiary, setBeneficiary] = useState<Beneficiary | null>(null);
  const [consents, setConsents] = useState<Consent[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshProfile = useCallback(async () => {
    try {
      const data = await api.getMe();
      setUser(data.user);
      setBeneficiary(data.beneficiary);
      setConsents(data.consents || []);
    } catch {
      setAuthToken(null);
      setUser(null);
      setBeneficiary(null);
      setConsents([]);
    }
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    setLoading(true);
    try {
      const res = await api.login(identifier, password);
      setAuthToken(res.token);
      setUser(res.user);
      setBeneficiary(res.beneficiary);
      const me = await api.getMe();
      setConsents(me.consents || []);
      return res.user;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (payload: Record<string, unknown>) => {
    setLoading(true);
    try {
      const res = await api.register(payload);
      setAuthToken(res.token);
      setUser(res.user);
      setBeneficiary(res.beneficiary);
      setConsents(res.consent ? [res.consent] : []);
      return res.user;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Ignore network errors on logout
    } finally {
      setAuthToken(null);
      setUser(null);
      setBeneficiary(null);
      setConsents([]);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, beneficiary, consents, loading, login, register, refreshProfile, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

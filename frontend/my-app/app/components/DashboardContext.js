'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthProfile } from '../lib/api';
import useAuthTheme from './auth/useAuthTheme';

const DashboardContext = createContext(null);

export function DashboardProvider({ children }) {
  const router = useRouter();
  const { theme, isDark, isClient, toggleTheme } = useAuthTheme();

  const [admin, setAdmin] = useState(null);
  const [adminLoading, setAdminLoading] = useState(true);
  const [adminError, setAdminError] = useState('');

  const logout = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
    }
    router.replace('/login');
  }, [router]);

  const refreshAdmin = useCallback(async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      setAdminLoading(false);
      router.replace('/login');
      return;
    }

    setAdminLoading(true);
    setAdminError('');
    try {
      const profile = await getAuthProfile();
      setAdmin(profile);
    } catch (err) {
      if (err?.status === 401) {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('token');
        }
        router.replace('/login');
        return;
      }
      setAdminError(err.message || 'Unable to load admin profile');
    } finally {
      setAdminLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      router.replace('/login');
      return;
    }

    getAuthProfile()
      .then((profile) => {
        if (active) setAdmin(profile);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.status === 401) {
          localStorage.removeItem('token');
          router.replace('/login');
          return;
        }
        setAdminError(err.message || 'Unable to load admin profile');
      })
      .finally(() => {
        if (active) setAdminLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <DashboardContext.Provider
      value={{
        admin,
        adminLoading,
        adminError,
        refreshAdmin,
        logout,
        theme,
        isDark,
        isClient,
        toggleTheme,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error('useDashboard must be used within a DashboardProvider');
  }
  return ctx;
}

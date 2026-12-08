import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { AuthContext } from './authContextValue';
import { ADMIN_UNAUTHORIZED_EVENT } from '../services/api';
import {
  getAdminProfile,
  loginAdmin as loginAdminApi,
  logoutAdmin as logoutAdminApi,
} from '../services/authService';

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const verifySession = useCallback(async () => {
    try {
      const profile = await getAdminProfile();
      if (profile && ['admin', 'superadmin'].includes(profile.role)) {
        setAdmin(profile);
      } else {
        setAdmin(null);
      }
    } catch {
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) verifySession();
    });
    return () => {
      cancelled = true;
    };
  }, [verifySession]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setAdmin((prev) => {
        if (prev) {
          toast.error('Your admin session has expired. Please sign in again.');
        }
        return null;
      });
    };

    window.addEventListener(ADMIN_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () =>
      window.removeEventListener(ADMIN_UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const login = useCallback(async (credentials) => {
    const loggedInAdmin = await loginAdminApi(credentials);
    setAdmin(loggedInAdmin);
    return loggedInAdmin;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutAdminApi();
    } finally {
      setAdmin(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        admin,
        loading,
        isAuthenticated: Boolean(admin),
        isSuperAdmin: admin?.role === 'superadmin',
        login,
        logout,
        refreshProfile: verifySession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

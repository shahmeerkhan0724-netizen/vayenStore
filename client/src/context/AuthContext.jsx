import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { AuthContext } from './authContextValue';
import { AUTH_UNAUTHORIZED_EVENT } from '../services/api';
import {
  getCurrentCustomer,
  loginCustomer as loginApi,
  logoutCustomer as logoutApi,
  registerCustomer as registerApi,
} from '../services/authService';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      const currentUser = await getCurrentCustomer();
      setUser(currentUser || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) checkSession();
    });
    return () => {
      cancelled = true;
    };
  }, [checkSession]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser((prev) => {
        if (prev) {
          toast.error('Your session expired. Please sign in again.');
        }
        return null;
      });
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () =>
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const login = useCallback(async (credentials) => {
    const loggedInUser = await loginApi(credentials);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload) => {
    const result = await registerApi(payload);
    if (result?.user) {
      setUser(result.user);
    }
    return result;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        setUser,
        refreshUser: checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

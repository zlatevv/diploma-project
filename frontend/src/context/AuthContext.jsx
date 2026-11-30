import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { authApi } from '../api/index.js';
import { AUTH_KEY } from '../api/client.js';
import { decodeJwt, extractRole } from '../utils/helpers.js';
import { readLocal } from '../utils/hooks.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => readLocal(AUTH_KEY, {}));

  const save = useCallback((next) => {
    setAuth(next);
    if (next.token) localStorage.setItem(AUTH_KEY, JSON.stringify(next));
    else localStorage.removeItem(AUTH_KEY);
  }, []);

  const logout = useCallback(() => save({}), [save]);

  const login = useCallback(async (email, password) => {
    const data = await authApi.login({ email, password });
    const token = data.token || data.accessToken || data.jwt || data.access_token;
    if (!token) throw new Error('The server did not return a token.');
    const claims = decodeJwt(token);
    const next = {
      token,
      userId: data.id ?? data.userId ?? data.user?.id ?? claims.userId ?? claims.id ?? claims.sub,
      role: extractRole(data.role, data.roles, data.user?.role, data.user?.roles, claims.role, claims.roles, claims.authorities),
      email: data.email ?? data.user?.email ?? claims.email ?? email,
      fullName: data.fullName ?? data.user?.fullName ?? claims.name,
    };
    save(next);
    return next;
  }, [save]);

  const register = useCallback((body) => authApi.register(body), []);

  useEffect(() => {
    const onUnauthorized = () => {
      if (readLocal(AUTH_KEY, {}).token) {
        logout();
        toast.error('Your session has expired. Please sign in again.');
      }
    };
    window.addEventListener('tms:unauthorized', onUnauthorized);
    return () => window.removeEventListener('tms:unauthorized', onUnauthorized);
  }, [logout]);

  const value = useMemo(
    () => ({ ...auth, isAuthenticated: !!auth.token, isAdmin: auth.role === 'ADMIN', login, register, logout }),
    [auth, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

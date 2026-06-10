import { useState, useCallback } from 'react';

const AUTH_KEY = 'ip_registry_auth';

export default function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => !!localStorage.getItem(AUTH_KEY)
  );

  const login = useCallback((address) => {
    localStorage.setItem(AUTH_KEY, address || 'connected');
    setIsAuthenticated(true);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_KEY);
    setIsAuthenticated(false);
  }, []);

  const walletAddress = localStorage.getItem(AUTH_KEY);

  return { isAuthenticated, login, logout, walletAddress };
}

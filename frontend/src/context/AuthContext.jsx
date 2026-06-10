import { createContext, useContext, useMemo, useState } from 'react';
import { login as loginRequest } from '../services/api';

const SESSION_KEY = 'ip_registry_session';

const AuthContext = createContext(null);

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readJson(SESSION_KEY, null));

  const isAuthenticated = !!user;

  function setAuthenticatedUser(sessionUser) {
    saveJson(SESSION_KEY, sessionUser);
    setUser(sessionUser);
  }

  async function login(aadhaar, password) {
    const loggedInUser = await loginRequest({
      aadhaar: aadhaar.trim(),
      password,
    });

    const sessionUser = {
      id: loggedInUser.id,
      name: loggedInUser.name,
      email: loggedInUser.email,
      aadhaar: loggedInUser.aadhaar,
      wallet_address: loggedInUser.wallet_address,
      blockchain_ids: loggedInUser.blockchain_ids || [],
    };

    setAuthenticatedUser(sessionUser);
    return sessionUser;
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  }

  const value = useMemo(
    () => ({ user, isAuthenticated, login, logout, setAuthenticatedUser }),
    [user, isAuthenticated]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}

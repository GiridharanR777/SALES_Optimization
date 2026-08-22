import { createContext, useContext, useEffect, useState } from "react";
import { fetchCurrentUser, login as loginApi, logout as logoutApi, signup as signupApi } from "../services/authService";
import { formatApiError, getAuthToken } from "../services/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getAuthToken()));
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function boot() {
      if (!getAuthToken()) {
        setLoading(false);
        return;
      }
      try {
        const next = await fetchCurrentUser();
        if (!cancelled) {
          setUser(next);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          logoutApi();
          setUser(null);
          setLoading(false);
        }
      }
    }
    boot();
    return () => {
      cancelled = true;
    };
  }, []);

  async function signup(payload) {
    setError(null);
    try {
      const data = await signupApi(payload);
      setUser(data.user);
      return data.user;
    } catch (err) {
      const formatted = formatApiError(err);
      setError(formatted);
      throw formatted;
    }
  }

  async function login(payload) {
    setError(null);
    try {
      const data = await loginApi(payload);
      setUser(data.user);
      return data.user;
    } catch (err) {
      const formatted = formatApiError(err);
      setError(formatted);
      throw formatted;
    }
  }

  function logout() {
    logoutApi();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, error, signup, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    return {
      user: null,
      loading: false,
      error: null,
      signup: async () => {},
      login: async () => {},
      logout: () => {},
    };
  }
  return ctx;
}

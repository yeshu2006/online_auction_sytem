import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('auction_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('auction_token')));

  const saveSession = (nextToken, nextUser) => {
    localStorage.setItem('auction_token', nextToken);
    setToken(nextToken);
    setUser(nextUser);
  };

  const clearSession = () => {
    localStorage.removeItem('auction_token');
    setToken(null);
    setUser(null);
  };

  const loadCurrentUser = async () => {
    const storedToken = localStorage.getItem('auction_token');
    if (!storedToken) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCurrentUser();
  }, []);

  const register = async (formData) => {
    const { data } = await api.post('/auth/register', formData);
    saveSession(data.token, data.user);
    return data.user;
  };

  const login = async (formData) => {
    const { data } = await api.post('/auth/login', formData);
    saveSession(data.token, data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      if (token) {
        await api.post('/auth/logout');
      }
    } catch {
      // Clear local session even if the token already expired
    } finally {
      clearSession();
    }
  };

  const updateWatchlist = (watchlist) => {
    setUser((prev) => (prev ? { ...prev, watchlist } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        register,
        login,
        logout,
        refreshUser: loadCurrentUser,
        updateWatchlist,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
};

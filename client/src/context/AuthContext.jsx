
import { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check whether a user is already logged in
  useEffect(() => {
    const verifyUser = async () => {
      const token = localStorage.getItem('preptrack_token');

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await authApi.getMe();
        setUser(response.user);
      } catch (error) {
        localStorage.removeItem('preptrack_token');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    verifyUser();
  }, []);

  // Register a new user
  const register = async (userData) => {
    const response = await authApi.register(userData);

    localStorage.setItem('preptrack_token', response.token);
    setUser(response.user);

    return response;
  };

  // Log in an existing user
  const login = async (credentials) => {
    const response = await authApi.login(credentials);

    localStorage.setItem('preptrack_token', response.token);
    setUser(response.user);

    return response;
  };

  // Log out the current user
  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      localStorage.removeItem('preptrack_token');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, register, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook to access authentication
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('vastrika_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('vastrika_token') || null;
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [isLoading, setIsLoading] = useState(false);

  // Sync token & user to localStorage
  useEffect(() => {
    if (token) {
      localStorage.setItem('vastrika_token', token);
    } else {
      localStorage.removeItem('vastrika_token');
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('vastrika_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('vastrika_user');
    }
  }, [user]);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('vastrika_user');
    localStorage.removeItem('vastrika_token');
  }, []);

  // Verify stored token on mount
  useEffect(() => {
    let active = true;
    if (!token) return;
    api.getProfile().then((res) => {
      if (!active) return;
      if (res.success && res.data) {
        setUser(res.data);
      } else if (res.status === 401) {
        logout();
      }
    }).catch(() => {});
    return () => {
      active = false;
    };
  }, [token, logout]);

  const login = useCallback(async (email, password) => {
    setIsLoading(true);
    try {
      const res = await api.login({ email, password });
      if (res.success && res.data) {
        setUser(res.data);
        setToken(res.data.token);
        setIsAuthModalOpen(false);
        return { success: true, user: res.data };
      }
      return { success: false, message: res.message || 'Login failed' };
    } catch (err) {
      return { success: false, message: err.message || 'Network error connecting to backend' };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (name, email, password, phone) => {
    setIsLoading(true);
    try {
      const res = await api.register({ name, email, password, phone });
      if (res.success && res.data) {
        setUser(res.data);
        setToken(res.data.token);
        setIsAuthModalOpen(false);
        return { success: true, user: res.data };
      }
      return { success: false, message: res.message || 'Registration failed' };
    } catch (err) {
      return { success: false, message: err.message || 'Network error connecting to backend' };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateUser = useCallback((updatedData) => {
    setUser(updatedData);
    if (updatedData?.token) {
      setToken(updatedData.token);
    }
  }, []);

  const openLogin = useCallback(() => {
    setAuthMode('login');
    setIsAuthModalOpen(true);
  }, []);

  const openRegister = useCallback(() => {
    setAuthMode('register');
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isAdmin: user?.role === 'admin',
        isLoading,
        isAuthModalOpen,
        authMode,
        setAuthMode,
        openLogin,
        openRegister,
        closeAuthModal,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

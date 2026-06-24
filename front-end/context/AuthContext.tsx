'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../lib/api/client';

type User = {
  id: string;
  email: string;
};

type AuthContextType = {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = typeof window !== 'undefined' ? localStorage.getItem('messages_app_token') : null;
    const savedUser = typeof window !== 'undefined' ? localStorage.getItem('messages_app_user') : null;

    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    const { accessToken, userId, email: returnedEmail } = response.data;
    const currentUser = { id: userId, email: returnedEmail };
    localStorage.setItem('messages_app_token', accessToken);
    localStorage.setItem('messages_app_user', JSON.stringify(currentUser));
    setToken(accessToken);
    setUser(currentUser);
  };

  const signUp = async (email: string, password: string) => {
    const response = await api.post('/auth/sign-up', { email, password });
    const createdUser = response.data;
    localStorage.setItem('messages_app_user', JSON.stringify(createdUser));
    setUser(createdUser);
    // Immediately login after signup
    await login(email, password);
  };

  const logout = () => {
    localStorage.removeItem('messages_app_token');
    localStorage.removeItem('messages_app_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, signUp, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

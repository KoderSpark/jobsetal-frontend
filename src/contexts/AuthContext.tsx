import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiUrl } from '@/lib/config';

export type UserRole = 'candidate' | 'recruiter' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
  isApproved?: boolean; // For recruiters
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  register: (userData: Partial<User> & { password: string }) => Promise<void>;
  updateUser: (partial: Partial<User>) => void;
  // Bumps whenever profile data (beyond top-level User) changes anywhere in the app
  profileVersion: number;
  // Call this after saving profile changes to trigger listeners (e.g., dashboard) to refetch/profile recompute
  notifyProfileUpdated: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileVersion, setProfileVersion] = useState(0);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
  const response = await fetch(apiUrl('/api/auth/login'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Login failed');
    }

    const data = await response.json();
    const userWithoutPassword = {
      id: data.id,
      name: data.name,
      email: data.email,
      role: data.role,
      avatar: data.avatar,
      isApproved: data.isApproved,
    };
    setUser(userWithoutPassword);
    localStorage.setItem('user', JSON.stringify(userWithoutPassword));
    localStorage.setItem('token', data.token);
    // Do not set any first-login flags here; redirect on registration only
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  const register = async (userData: Partial<User> & { password: string }) => {
  const response = await fetch(apiUrl('/api/auth/register'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Registration failed');
    }

    const data = await response.json();
    const userWithoutPassword = {
      id: data.id,
      name: data.name,
      email: data.email,
      role: data.role,
      avatar: data.avatar,
      isApproved: data.isApproved,
    };

    // Only set user if not a recruiter (recruiters need approval)
    if (userData.role !== 'recruiter') {
      setUser(userWithoutPassword);
      localStorage.setItem('user', JSON.stringify(userWithoutPassword));
      localStorage.setItem('token', data.token);
      // Registration flow handles redirect; no persistent first-login flag needed
    }
  };

  const updateUser = (partial: Partial<User>) => {
    setUser((prev) => {
      const merged = { ...(prev as User), ...partial } as User;
      localStorage.setItem('user', JSON.stringify(merged));
      return merged;
    });
  };

  const notifyProfileUpdated = () => {
    setProfileVersion((v) => v + 1);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register, updateUser, profileVersion, notifyProfileUpdated }}>
      {children}
    </AuthContext.Provider>
  );
};

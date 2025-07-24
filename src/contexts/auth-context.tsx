
'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Engineer } from '@/lib/schema';
import { useEngineers } from './engineer-context';
import { useToast } from '@/hooks/use-toast';

const AUTH_STORAGE_KEY = 'auth-technician';

interface AuthContextType {
  authenticatedTechnician: Engineer | null;
  loading: boolean;
  login: (technicianId: string, securityCode: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authenticatedTechnician, setAuthenticatedTechnician] = useState<Engineer | null>(null);
  const [loading, setLoading] = useState(true);
  const { engineers, loading: engineersLoading } = useEngineers();
  const { toast } = useToast();

  useEffect(() => {
    // Attempt to load authenticated technician from session storage on initial load
    try {
      const storedTechnician = sessionStorage.getItem(AUTH_STORAGE_KEY);
      if (storedTechnician) {
        setAuthenticatedTechnician(JSON.parse(storedTechnician));
      }
    } catch (error) {
      console.error("Failed to load authenticated technician from sessionStorage", error);
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (technicianId: string, securityCode: string): Promise<boolean> => {
    if (engineersLoading) {
      toast({ title: 'Please wait', description: 'Technician data is still loading.', variant: 'default' });
      return false;
    }

    const technician = engineers.find(e => e.id === technicianId);

    if (!technician) {
      toast({ title: 'Login Failed', description: 'Technician not found.', variant: 'destructive' });
      return false;
    }

    if (technician.securityCode === securityCode) {
      setAuthenticatedTechnician(technician);
      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(technician));
      toast({ title: 'Login Successful', description: `Welcome, ${technician.firstName}!` });
      return true;
    } else {
      toast({ title: 'Login Failed', description: 'Invalid security code.', variant: 'destructive' });
      return false;
    }
  }, [engineers, engineersLoading, toast]);

  const logout = useCallback(() => {
    setAuthenticatedTechnician(null);
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    toast({ title: 'Logged Out', description: 'You have been successfully logged out.' });
  }, [toast]);

  const value = { authenticatedTechnician, loading, login, logout };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

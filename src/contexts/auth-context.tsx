
'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Engineer } from '@/lib/schema';
import { useEngineers } from './engineer-context';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

const TECHNICIAN_AUTH_KEY = 'auth-technician';
const ADMIN_AUTH_KEY = 'auth-admin';

interface AuthContextType {
  authenticatedTechnician: Engineer | null;
  isAdmin: boolean;
  loading: boolean;
  login: (technicianId: string, securityCode: string) => Promise<boolean>;
  loginAdmin: (password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authenticatedTechnician, setAuthenticatedTechnician] = useState<Engineer | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const { engineers, loading: engineersLoading } = useEngineers();
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    setLoading(true);
    try {
      const storedTechnician = sessionStorage.getItem(TECHNICIAN_AUTH_KEY);
      if (storedTechnician) {
        setAuthenticatedTechnician(JSON.parse(storedTechnician));
      }
      const storedAdmin = sessionStorage.getItem(ADMIN_AUTH_KEY);
      if (storedAdmin) {
        setIsAdmin(JSON.parse(storedAdmin));
      }
    } catch (error) {
      console.error("Failed to load auth state from sessionStorage", error);
      sessionStorage.removeItem(TECHNICIAN_AUTH_KEY);
      sessionStorage.removeItem(ADMIN_AUTH_KEY);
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
      setIsAdmin(false);
      sessionStorage.setItem(TECHNICIAN_AUTH_KEY, JSON.stringify(technician));
      sessionStorage.removeItem(ADMIN_AUTH_KEY);
      toast({ title: 'Login Successful', description: `Welcome, ${technician.firstName}!` });
      return true;
    } else {
      toast({ title: 'Login Failed', description: 'Invalid security code.', variant: 'destructive' });
      return false;
    }
  }, [engineers, engineersLoading, toast]);

  const loginAdmin = useCallback(async (password: string): Promise<boolean> => {
    // This is a simplified check. In a real app, this would be a server call.
    // The password should be stored in an environment variable on the server.
    // For this prototype, we'll just check a hardcoded value.
    if (password === process.env.NEXT_PUBLIC_ADMIN_PASSWORD) {
        setIsAdmin(true);
        setAuthenticatedTechnician(null);
        sessionStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify(true));
        sessionStorage.removeItem(TECHNICIAN_AUTH_KEY);
        toast({ title: 'Admin Login Successful', description: 'Welcome, Admin!' });
        return true;
    } else {
        toast({ title: 'Admin Login Failed', description: 'Incorrect password.', variant: 'destructive' });
        return false;
    }
  }, [toast]);


  const logout = useCallback(() => {
    const wasAdmin = isAdmin;
    setAuthenticatedTechnician(null);
    setIsAdmin(false);
    sessionStorage.removeItem(TECHNICIAN_AUTH_KEY);
    sessionStorage.removeItem(ADMIN_AUTH_KEY);
    toast({ title: 'Logged Out', description: 'You have been successfully logged out.' });
    if(wasAdmin){
        router.push('/auth/admin');
    } else {
        router.push('/auth/technician');
    }
  }, [toast, router, isAdmin]);

  const value = { authenticatedTechnician, isAdmin, loading, login, loginAdmin, logout };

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

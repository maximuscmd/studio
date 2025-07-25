
'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Engineer, Client, ContactPerson } from '@/lib/schema';
import { useEngineers } from './engineer-context';
import { useClients } from './client-context';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid';

const TECHNICIAN_AUTH_KEY = 'auth-technician';
const CLIENT_AUTH_KEY = 'auth-client';
const ADMIN_AUTH_KEY = 'auth-admin';

interface AuthenticatedClient {
  client: Client;
  contact: ContactPerson;
}

interface AuthContextType {
  authenticatedTechnician: Engineer | null;
  authenticatedClient: AuthenticatedClient | null;
  isAdmin: boolean;
  loading: boolean;
  login: (technicianId: string, securityCode: string) => Promise<boolean>;
  loginAdmin: (password: string) => Promise<boolean>;
  loginClient: (clientId: string, contactPersonName: string, contactId: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authenticatedTechnician, setAuthenticatedTechnician] = useState<Engineer | null>(null);
  const [authenticatedClient, setAuthenticatedClient] = useState<AuthenticatedClient | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const { engineers, loading: engineersLoading } = useEngineers();
  const { clients, loading: clientsLoading, updateClient } = useClients();
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    setLoading(true);
    try {
      const storedTechnician = sessionStorage.getItem(TECHNICIAN_AUTH_KEY);
      if (storedTechnician) setAuthenticatedTechnician(JSON.parse(storedTechnician));
      
      const storedClient = sessionStorage.getItem(CLIENT_AUTH_KEY);
      if (storedClient) setAuthenticatedClient(JSON.parse(storedClient));

      const storedAdmin = sessionStorage.getItem(ADMIN_AUTH_KEY);
      if (storedAdmin) setIsAdmin(JSON.parse(storedAdmin));

    } catch (error) {
      console.error("Failed to load auth state from sessionStorage", error);
      sessionStorage.clear();
    } finally {
      setLoading(false);
    }
  }, []);

  const clearAllAuth = () => {
    setAuthenticatedTechnician(null);
    setAuthenticatedClient(null);
    setIsAdmin(false);
    sessionStorage.removeItem(TECHNICIAN_AUTH_KEY);
    sessionStorage.removeItem(CLIENT_AUTH_KEY);
    sessionStorage.removeItem(ADMIN_AUTH_KEY);
  };
  
  const login = useCallback(async (technicianId: string, securityCode: string): Promise<boolean> => {
    if (engineersLoading) {
      toast({ title: 'Please wait', description: 'Technician data is still loading.' });
      return false;
    }
    const technician = engineers.find(e => e.id === technicianId);
    if (!technician) {
      toast({ title: 'Login Failed', description: 'Technician not found.', variant: 'destructive' });
      return false;
    }
    if (technician.securityCode === securityCode) {
      clearAllAuth();
      setAuthenticatedTechnician(technician);
      sessionStorage.setItem(TECHNICIAN_AUTH_KEY, JSON.stringify(technician));
      toast({ title: 'Login Successful', description: `Welcome, ${technician.firstName}!` });
      return true;
    } else {
      toast({ title: 'Login Failed', description: 'Invalid security code.', variant: 'destructive' });
      return false;
    }
  }, [engineers, engineersLoading, toast]);

  const loginAdmin = useCallback(async (password: string): Promise<boolean> => {
    if (password === process.env.NEXT_PUBLIC_ADMIN_PASSWORD) {
      clearAllAuth();
      setIsAdmin(true);
      sessionStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify(true));
      toast({ title: 'Admin Login Successful', description: 'Welcome, Admin!' });
      return true;
    } else {
      toast({ title: 'Admin Login Failed', description: 'Incorrect password.', variant: 'destructive' });
      return false;
    }
  }, [toast]);

  const loginClient = useCallback(async (clientId: string, contactPersonName: string, contactId: string): Promise<boolean> => {
      if (clientsLoading) {
        toast({ title: 'Please wait', description: 'Client data is still loading.' });
        return false;
      }
      
      const client = clients.find(c => c.id === clientId);
      if (!client) {
        toast({ title: 'Login Failed', description: 'Client company not found.', variant: 'destructive' });
        return false;
      }

      let contactPerson = client.contactPersons?.find(cp => `${cp.firstName} ${cp.lastName || ''}`.trim() === contactPersonName);
      
      if (!contactPerson) {
        toast({ title: 'Login Failed', description: 'Contact person not found.', variant: 'destructive' });
        return false;
      }
      
      if (!contactPerson.id) {
          // First time login, assign ID
          contactPerson.id = uuidv4();
          await updateClient(client.id, { contactPersons: client.contactPersons });
      }

      if (contactPerson.id === contactId) {
          clearAllAuth();
          const authData = { client, contact: contactPerson };
          setAuthenticatedClient(authData);
          sessionStorage.setItem(CLIENT_AUTH_KEY, JSON.stringify(authData));
          toast({ title: 'Login Successful', description: `Welcome, ${contactPersonName}!` });
          return true;
      } else {
          toast({ title: 'Login Failed', description: 'Invalid password (Contact ID).', variant: 'destructive' });
          return false;
      }

  }, [clients, clientsLoading, toast, updateClient]);

  const logout = useCallback(() => {
    const wasAdmin = isAdmin;
    const wasClient = !!authenticatedClient;
    
    clearAllAuth();

    toast({ title: 'Logged Out', description: 'You have been successfully logged out.' });

    if(wasAdmin){
        router.push('/auth/admin');
    } else if (wasClient) {
        router.push('/auth/client');
    } else {
        router.push('/auth/technician');
    }
  }, [toast, router, isAdmin, authenticatedClient]);

  const value = { authenticatedTechnician, authenticatedClient, isAdmin, loading, login, loginAdmin, loginClient, logout };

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

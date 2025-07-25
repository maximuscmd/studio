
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

interface LoginResult {
  success: boolean;
  message?: string;
  name?: string;
}

interface AuthContextType {
  authenticatedTechnician: Engineer | null;
  authenticatedClient: AuthenticatedClient | null;
  isAdmin: boolean;
  loading: boolean;
  login: (username: string, password_or_code: string) => Promise<LoginResult>;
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
  
  const login = useCallback(async (username: string, passwordOrCode: string): Promise<LoginResult> => {
    if (engineersLoading || clientsLoading) {
      return { success: false, message: 'Authentication data is still loading. Please try again in a moment.' };
    }

    // Attempt to log in as admin
    if (username.toLowerCase() === 'admin' && passwordOrCode === process.env.NEXT_PUBLIC_ADMIN_PASSWORD) {
        clearAllAuth();
        setIsAdmin(true);
        sessionStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify(true));
        return { success: true, name: 'Admin' };
    }

    // Attempt to log in as a technician
    const technician = engineers.find(e => e.username && e.username.toLowerCase() === username.toLowerCase());
    if (technician) {
      if (technician.securityCode === passwordOrCode) {
        clearAllAuth();
        setAuthenticatedTechnician(technician);
        sessionStorage.setItem(TECHNICIAN_AUTH_KEY, JSON.stringify(technician));
        return { success: true, name: technician.firstName };
      } else {
        return { success: false, message: 'Invalid security code for technician.' };
      }
    }

    // Attempt to log in as a client contact
    for (const client of clients) {
      let contactPerson = client.contactPersons?.find(cp => cp.username && cp.username.toLowerCase() === username.toLowerCase());
      
      if (contactPerson) {
        if (!contactPerson.id) { // First time login, password is their username
          if (passwordOrCode === contactPerson.username) {
            contactPerson.id = uuidv4(); // Assign a unique ID as the new password
            await updateClient(client.id, { contactPersons: client.contactPersons });
            toast({
                title: 'Password Set!',
                description: `Your new password is: ${contactPerson.id}. Please use this for future logins.`,
                duration: 10000,
            });
          } else {
            return { success: false, message: 'For first-time login, enter your username as the password.' };
          }
        }
        
        if (contactPerson.id === passwordOrCode) {
          clearAllAuth();
          const authData = { client, contact: contactPerson };
          setAuthenticatedClient(authData);
          sessionStorage.setItem(CLIENT_AUTH_KEY, JSON.stringify(authData));
          return { success: true, name: contactPerson.firstName };
        } else {
           return { success: false, message: 'Invalid password for client contact.' };
        }
      }
    }

    return { success: false, message: 'User not found or password incorrect.' };
  }, [engineers, clients, engineersLoading, clientsLoading, updateClient, toast]);

  const logout = useCallback(() => {
    const wasAdmin = isAdmin;
    
    clearAllAuth();

    toast({ title: 'Logged Out', description: 'You have been successfully logged out.' });

    router.push('/auth/technician');

  }, [toast, router, isAdmin]);

  const value = { authenticatedTechnician, authenticatedClient, isAdmin, loading, login, logout };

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

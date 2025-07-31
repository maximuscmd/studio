
'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Engineer, Client, ContactPerson } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { collection, addDoc, serverTimestamp, getDocs, query, where, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const TECHNICIAN_AUTH_KEY = 'auth-technician';
const CLIENT_AUTH_KEY = 'auth-client';
const ADMIN_AUTH_KEY = 'auth-admin';
const DEFAULT_PASSWORD = 'solna1234';

interface AuthenticatedClient {
  client: Client;
  contact: ContactPerson;
}

interface LoginResult {
  success: boolean;
  message?: string;
  name?: string;
  forcePasswordChange?: boolean;
}

interface AuthContextType {
  authenticatedTechnician: Engineer | null;
  authenticatedClient: AuthenticatedClient | null;
  isAdmin: boolean;
  loading: boolean;
  login: (username: string, password_or_code: string, engineers: Engineer[], clients: Client[]) => Promise<LoginResult>;
  logout: (isChangingPassword?: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authenticatedTechnician, setAuthenticatedTechnician] = useState<Engineer | null>(null);
  const [authenticatedClient, setAuthenticatedClient] = useState<AuthenticatedClient | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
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
  
 const login = useCallback(async (username: string, passwordOrCode: string, engineers: Engineer[], clients: Client[]): Promise<LoginResult> => {
    clearAllAuth();

    // System admin login, distinct from technician admin role
    if (username.toLowerCase() === 'admin' && passwordOrCode === 'admin123') {
        const q = query(collection(db, "engineers"), where("username", "==", "admin"));
        const adminUserSnapshot = await getDocs(q);

        let systemAdminUser: Engineer;

        if (adminUserSnapshot.empty) {
            // First time super admin logs in, create organization and user
            const clientDocRef = await addDoc(collection(db, "clients"), {
                name: "System Administration",
                code: "SYSADM",
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            });
            const organizationId = clientDocRef.id;

            const adminData = {
                username: 'admin',
                firstName: 'System',
                lastName: 'Admin',
                role: 'admin' as const,
                securityCode: 'admin123',
                organizationId: organizationId,
                companyName: "System Administration",
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            };
            const adminDocRef = await addDoc(collection(db, "engineers"), adminData);
            systemAdminUser = { ...adminData, id: adminDocRef.id, organizationId };
        } else {
            const adminDoc = adminUserSnapshot.docs[0];
            systemAdminUser = { ...adminDoc.data(), id: adminDoc.id } as Engineer;
        }

        setIsAdmin(true);
        sessionStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify(true));
        setAuthenticatedTechnician(systemAdminUser);
        sessionStorage.setItem(TECHNICIAN_AUTH_KEY, JSON.stringify(systemAdminUser));
        return { success: true, name: 'Admin' };
    }

    const technician = engineers.find(e => e.username && e.username.toLowerCase() === username.toLowerCase());
    if (technician) {
      if (technician.securityCode === passwordOrCode) {
        setAuthenticatedTechnician(technician);
        sessionStorage.setItem(TECHNICIAN_AUTH_KEY, JSON.stringify(technician));

        if (technician.role === 'admin') {
           setIsAdmin(true);
           sessionStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify(true));
        }

        return { success: true, name: technician.firstName };
      } else {
        return { success: false, message: 'Invalid security code for technician.' };
      }
    }

    for (const client of clients) {
      const contactPerson = client.contactPersons?.find(cp => cp.username && cp.username.toLowerCase() === username.toLowerCase());
      
      if (contactPerson && contactPerson.securityCode === passwordOrCode) {
        const authData = { client, contact: contactPerson };
        setAuthenticatedClient(authData);
        sessionStorage.setItem(CLIENT_AUTH_KEY, JSON.stringify(authData));
        
        if (passwordOrCode === DEFAULT_PASSWORD) {
          return { success: true, name: contactPerson.firstName, forcePasswordChange: true };
        }

        return { success: true, name: contactPerson.firstName };
      }
    }

    return { success: false, message: 'User not found or password incorrect.' };
  }, []);


  const logout = useCallback((isChangingPassword = false) => {
    clearAllAuth();

    if (!isChangingPassword) {
      toast({ title: 'Logged Out', description: 'You have been successfully logged out.' });
      router.push('/portal');
    } else {
       router.push('/auth/technician');
    }

  }, [toast, router]);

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

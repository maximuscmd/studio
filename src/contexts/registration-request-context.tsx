
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';

export type TechnicianRequestData = {
  type: 'technician';
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone: string;
  specialization?: string;
  companyName?: string;
};

export type ClientRequestData = {
  type: 'client';
  clientId: string;
  clientName: string; 
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone: string;
  occupation: string;
};

export type RegistrationRequest = (TechnicianRequestData | ClientRequestData) & {
  id: string;
  createdAt: Date;
};

interface RegistrationRequestContextType {
  requests: RegistrationRequest[];
  loading: boolean;
  addRequest: (newRequestData: Omit<RegistrationRequest, 'id' | 'createdAt'>) => Promise<void>;
  approveRequest: (requestId: string) => Promise<void>;
  rejectRequest: (requestId: string) => Promise<void>;
}

const RegistrationRequestContext = createContext<RegistrationRequestContextType | undefined>(undefined);

const REQUESTS_STORAGE_KEY = 'solna-registration-requests';
const STORAGE_EVENT_KEY = 'solna-storage-changed';

const triggerStorageUpdate = () => {
  window.dispatchEvent(new Event(STORAGE_EVENT_KEY));
};

export function RegistrationRequestProvider({ children }: { children: ReactNode }) {
  const [requests, setRequests] = useState<RegistrationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  
  const loadRequestsFromStorage = useCallback(() => {
    setLoading(true);
    try {
      const storedRequests = localStorage.getItem(REQUESTS_STORAGE_KEY);
      if (storedRequests) {
        setRequests(JSON.parse(storedRequests).map((r: any) => ({ ...r, createdAt: new Date(r.createdAt) })));
      }
    } catch (error) {
      console.error("Failed to load requests from localStorage", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequestsFromStorage();

    const handleStorageChange = () => {
      loadRequestsFromStorage();
    };

    window.addEventListener(STORAGE_EVENT_KEY, handleStorageChange);
    return () => {
      window.removeEventListener(STORAGE_EVENT_KEY, handleStorageChange);
    };
  }, [loadRequestsFromStorage]);
  
  const saveRequestsToStorage = useCallback((updatedRequests: RegistrationRequest[]) => {
    try {
      localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(updatedRequests));
      setRequests(updatedRequests);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Failed to save requests to localStorage", error);
      toast({ title: "Error", description: "Could not save requests.", variant: "destructive" });
    }
  }, [toast]);

  const addRequest = useCallback(async (requestData: Omit<RegistrationRequest, 'id' | 'createdAt'>) => {
    const newRequest: RegistrationRequest = {
      ...requestData,
      id: uuidv4(),
      createdAt: new Date(),
    };
    const updatedRequests = [...requests, newRequest].sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime());
    saveRequestsToStorage(updatedRequests);
  }, [requests, saveRequestsToStorage]);

  const approveRequest = useCallback(async (requestId: string) => {
    const updatedRequests = requests.filter(r => r.id !== requestId);
    saveRequestsToStorage(updatedRequests);
  }, [requests, saveRequestsToStorage]);

  const rejectRequest = useCallback(async (requestId: string) => {
    const updatedRequests = requests.filter(r => r.id !== requestId);
    saveRequestsToStorage(updatedRequests);
  }, [requests, saveRequestsToStorage]);

  return (
    <RegistrationRequestContext.Provider value={{ requests, loading, addRequest, approveRequest, rejectRequest }}>
      {children}
    </RegistrationRequestContext.Provider>
  );
}

export function useRegistrationRequests() {
  const context = useContext(RegistrationRequestContext);
  if (context === undefined) {
    throw new Error('useRegistrationRequests must be used within a RegistrationRequestProvider');
  }
  return context;
}

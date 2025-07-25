
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { get, set, del, keys } from 'idb-keyval';

const REQUEST_STORE_PREFIX = 'registration-request-';
const REQUEST_STORAGE_EVENT = 'request-storage-changed';

export type TechnicianRequestData = {
  type: 'technician';
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone: string;
  companyName: string;
  specialization?: string;
};

export type ClientRequestData = {
  type: 'client';
  clientId: string;
  clientName: string; // Store name for easy display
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

const triggerStorageUpdate = () => {
    window.dispatchEvent(new Event(REQUEST_STORAGE_EVENT));
};

export function RegistrationRequestProvider({ children }: { children: ReactNode }) {
  const [requests, setRequests] = useState<RegistrationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const allKeys = await keys();
      const requestKeys = allKeys.filter(key => typeof key === 'string' && key.startsWith(REQUEST_STORE_PREFIX));
      
      const requestDataPromises = requestKeys.map(key => get(key as string));
      
      const storedRequests = await Promise.all(requestDataPromises);
      
      const parsedRequests = storedRequests.filter(Boolean).map((r: any) => ({
        ...r,
        createdAt: r.createdAt ? new Date(r.createdAt) : new Date(),
      }));

      const sortedRequests = parsedRequests.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      setRequests(sortedRequests);

    } catch (error) {
      console.error("Failed to load requests from IndexedDB", error);
      toast({ title: "Error", description: "Could not load registration requests.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchRequests();
    
    const handleStorageChange = () => {
        fetchRequests();
    };

    window.addEventListener(REQUEST_STORAGE_EVENT, handleStorageChange);
    return () => {
        window.removeEventListener(REQUEST_STORAGE_EVENT, handleStorageChange);
    };
  }, [fetchRequests]);

  const addRequest = useCallback(async (requestData: Omit<RegistrationRequest, 'id' | 'createdAt'>) => {
    const newRequest: RegistrationRequest = {
      ...requestData,
      id: uuidv4(),
      createdAt: new Date(),
    };
    try {
      await set(`${REQUEST_STORE_PREFIX}${newRequest.id}`, newRequest);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Error adding request: ", error);
      toast({ title: "Error", description: "Failed to save registration request.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const approveRequest = useCallback(async (requestId: string) => {
    // The actual user creation logic will be handled in the component
    // This function just removes the request from the pending list
    await del(`${REQUEST_STORE_PREFIX}${requestId}`);
    triggerStorageUpdate();
  }, []);

  const rejectRequest = useCallback(async (requestId: string) => {
    await del(`${REQUEST_STORE_PREFIX}${requestId}`);
    triggerStorageUpdate();
  }, []);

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

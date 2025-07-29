
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { collection, getDocs, addDoc, doc, deleteDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { useSyncStatus } from './sync-status-context';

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

export function RegistrationRequestProvider({ children }: { children: ReactNode }) {
  const [requests, setRequests] = useState<RegistrationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { setPendingWrites, decrementPendingWrites } = useSyncStatus();

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, "registrationRequests"));
      const requestsData = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: (data.createdAt as Timestamp)?.toDate(),
        } as RegistrationRequest;
      });
      setRequests(requestsData.sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime()));
    } catch (error) {
      console.error("Error fetching requests: ", error);
      toast({ title: "Error", description: "Could not load registration requests from Firestore.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);
  
  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const addRequest = useCallback(async (requestData: Omit<RegistrationRequest, 'id' | 'createdAt'>) => {
    setPendingWrites(prev => prev + 1);
    try {
      await addDoc(collection(db, "registrationRequests"), {
        ...requestData,
        createdAt: serverTimestamp(),
      });
      await fetchRequests();
    } catch (error) {
      console.error("Error adding request: ", error);
      toast({ title: "Error", description: "Could not submit registration request.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [fetchRequests, toast, setPendingWrites, decrementPendingWrites]);

  const processRequest = useCallback(async (requestId: string) => {
    setPendingWrites(prev => prev + 1);
    try {
      await deleteDoc(doc(db, "registrationRequests", requestId));
      await fetchRequests();
    } catch (error) {
      console.error("Error processing request: ", error);
      toast({ title: "Error", description: "Could not process request.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [fetchRequests, toast, setPendingWrites, decrementPendingWrites]);
  
  return (
    <RegistrationRequestContext.Provider value={{ requests, loading, addRequest, approveRequest: processRequest, rejectRequest: processRequest }}>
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

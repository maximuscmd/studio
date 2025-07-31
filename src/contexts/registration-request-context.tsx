
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, addDoc, doc, deleteDoc, serverTimestamp, Timestamp, query, where } from 'firebase/firestore';
import { useSyncStatus } from './sync-status-context';
import { useAuth } from './auth-context';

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
  organizationId: string; 
};

interface RegistrationRequestContextType {
  requests: RegistrationRequest[];
  loading: boolean;
  addRequest: (newRequestData: Omit<RegistrationRequest, 'id' | 'createdAt'>) => Promise<void>;
  approveRequest: (requestId: string) => Promise<void>;
  rejectRequest: (requestId: string) => Promise<void>;
}

const RegistrationRequestContext = createContext<RegistrationRequestContextType | undefined>(undefined);

const safeToDate = (timestamp: any): Date | undefined => {
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate();
  }
  if (timestamp instanceof Date) {
    return timestamp;
  }
  return undefined;
};

export function RegistrationRequestProvider({ children }: { children: ReactNode }) {
  const [requests, setRequests] = useState<RegistrationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { setPendingWrites, decrementPendingWrites } = useSyncStatus();
  const { authenticatedTechnician, loading: authLoading } = useAuth();
  
  const organizationId = authenticatedTechnician?.organizationId;

  useEffect(() => {
    if (authLoading || !db || !organizationId) {
        setRequests([]);
        setLoading(false);
        return;
    }
    
    setLoading(true);
    // Filter requests by the logged-in admin's organizationId
    const q = query(collection(db, "registrationRequests"), where("organizationId", "==", organizationId));

    const unsubscribe = onSnapshot(q,
      (querySnapshot) => {
        const requestsData = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            ...data,
            id: doc.id,
            createdAt: safeToDate(data.createdAt),
          } as RegistrationRequest;
        });
        setRequests(requestsData.sort((a,b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0)));
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching requests: ", error);
        toast({ title: "Error", description: "Could not load registration requests. Check permissions.", variant: "destructive" });
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [toast, authLoading, organizationId]);
  

  const addRequest = useCallback(async (requestData: Omit<RegistrationRequest, 'id' | 'createdAt'>) => {
    if (!db) throw new Error("Firestore is not initialized.");
    if (!requestData.organizationId) throw new Error("Organization ID is required for a registration request.");
    
    setPendingWrites(prev => prev + 1);
    try {
      await addDoc(collection(db, "registrationRequests"), {
        ...requestData,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error adding request: ", error);
      toast({ title: "Error", description: "Could not submit registration request.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);

  const processRequest = useCallback(async (requestId: string) => {
    if (!db) throw new Error("Firestore is not initialized.");
    setPendingWrites(prev => prev + 1);
    try {
      await deleteDoc(doc(db, "registrationRequests", requestId));
    } catch (error) {
      console.error("Error processing request: ", error);
      toast({ title: "Error", description: "Could not process request.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);
  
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

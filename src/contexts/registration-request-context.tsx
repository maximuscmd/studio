
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { getDb } from '@/lib/firebase';
import { 
  collection, 
  addDoc, 
  deleteDoc, 
  doc, 
  onSnapshot,
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';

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

const convertTimestamps = (data: any): any => {
  if (data instanceof Timestamp) {
    return data.toDate();
  }
  if (Array.isArray(data)) {
    return data.map(convertTimestamps);
  }
  if (data !== null && typeof data === 'object') {
    const newObj: { [key: string]: any } = {};
    for (const key in data) {
      newObj[key] = convertTimestamps(data[key]);
    }
    return newObj;
  }
  return data;
};

export function RegistrationRequestProvider({ children }: { children: ReactNode }) {
  const [requests, setRequests] = useState<RegistrationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    setLoading(true);
    try {
      const db = getDb();
      const requestsCollection = collection(db, 'registration-requests');
      const unsubscribe = onSnapshot(requestsCollection, (snapshot) => {
        const requestsData = snapshot.docs.map(doc => {
          const data = doc.data();
          const convertedData = convertTimestamps(data);
          return {
            id: doc.id,
            ...convertedData,
          } as RegistrationRequest;
        });
        setRequests(requestsData.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()));
        setLoading(false);
      }, (error) => {
        console.error("Error fetching requests from Firestore: ", error);
        toast({ title: "Error", description: "Could not load registration requests from the cloud.", variant: "destructive" });
        setLoading(false);
      });

      return () => unsubscribe();
    } catch (e) {
      setLoading(false);
    }
  }, [toast]);


  const addRequest = useCallback(async (requestData: Omit<RegistrationRequest, 'id' | 'createdAt'>) => {
    const db = getDb();
    const newRequest = {
      ...requestData,
      createdAt: serverTimestamp(),
    };
    try {
      await addDoc(collection(db, 'registration-requests'), newRequest);
    } catch (error) {
      console.error("Error adding request: ", error);
      toast({ title: "Error", description: "Failed to save registration request to the cloud.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const approveRequest = useCallback(async (requestId: string) => {
    const db = getDb();
    try {
      await deleteDoc(doc(db, 'registration-requests', requestId));
    } catch (error) {
       console.error("Error approving request: ", error);
       toast({ title: "Error", description: "Failed to remove approved request.", variant: "destructive" });
       throw error;
    }
  }, [toast]);

  const rejectRequest = useCallback(async (requestId: string) => {
    const db = getDb();
    try {
      await deleteDoc(doc(db, 'registration-requests', requestId));
    } catch (error) {
       console.error("Error rejecting request: ", error);
       toast({ title: "Error", description: "Failed to remove rejected request.", variant: "destructive" });
       throw error;
    }
  }, [toast]);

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

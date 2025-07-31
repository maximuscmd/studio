
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Client } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc, writeBatch, serverTimestamp, Timestamp, query, where } from 'firebase/firestore';
import { useSyncStatus } from './sync-status-context';
import { useAuth } from './auth-context';

interface ClientContextType {
  clients: Client[];
  loading: boolean;
  addClient: (newClient: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateClient: (clientId: string, updatedClient: Partial<Client>) => Promise<void>;
  deleteClient: (clientId: string) => Promise<void>;
  deleteClients: (clientIds: string[]) => Promise<void>;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

const safeToDate = (timestamp: any): Date | undefined => {
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate();
  }
  if (timestamp instanceof Date) {
    return timestamp;
  }
  return undefined;
};


export function ClientProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { setPendingWrites, decrementPendingWrites } = useSyncStatus();
  const { authenticatedTechnician, loading: authLoading } = useAuth();
  
  const organizationId = authenticatedTechnician?.organizationId;

  useEffect(() => {
    if (authLoading || !db || !organizationId) {
      setClients([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(collection(db, "clients"), where("organizationId", "==", organizationId));
    
    const unsubscribe = onSnapshot(q, 
      (querySnapshot) => {
        const clientsData = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            ...data,
            id: doc.id,
            createdAt: safeToDate(data.createdAt),
            updatedAt: safeToDate(data.updatedAt),
          } as Client;
        });
        setClients(clientsData.sort((a, b) => a.name.localeCompare(b.name)));
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching clients: ", error);
        toast({ title: "Error", description: "Could not load client data. Check permissions.", variant: "destructive" });
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [toast, authLoading, organizationId]);

  const addClient = useCallback(async (clientData: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (!db || !organizationId) throw new Error("Firestore is not initialized or user is not in an organization.");
    setPendingWrites(prev => prev + 1);
    try {
      await addDoc(collection(db, "clients"), {
        ...clientData,
        organizationId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error adding client: ", error);
      toast({ title: "Error", description: "Could not add new client.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites, organizationId]);

  const updateClient = useCallback(async (clientId: string, clientData: Partial<Client>) => {
    if (!db) throw new Error("Firestore is not initialized.");
    setPendingWrites(prev => prev + 1);
    try {
      const clientRef = doc(db, "clients", clientId);
      const updateData = { ...clientData };
      delete updateData.createdAt;
      delete updateData.updatedAt;

      await updateDoc(clientRef, {
        ...updateData,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error updating client: ", error);
      toast({ title: "Error", description: "Could not update client.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);

  const deleteClient = useCallback(async (clientId: string) => {
    if (!db) throw new Error("Firestore is not initialized.");
    setPendingWrites(prev => prev + 1);
    try {
      await deleteDoc(doc(db, "clients", clientId));
    } catch (error) {
      console.error("Error deleting client: ", error);
      toast({ title: "Error", description: "Could not delete client.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);
  
  const deleteClients = useCallback(async (clientIds: string[]) => {
    if (!db) throw new Error("Firestore is not initialized.");
    setPendingWrites(prev => prev + clientIds.length);
    const batch = writeBatch(db);
    try {
      clientIds.forEach(id => {
        const docRef = doc(db, "clients", id);
        batch.delete(docRef);
      });
      await batch.commit();
    } catch (error) {
      console.error("Error deleting clients: ", error);
      toast({ title: "Error", description: "Could not delete selected clients.", variant: "destructive" });
      throw error;
    } finally {
      clientIds.forEach(() => decrementPendingWrites());
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);

  return (
    <ClientContext.Provider value={{ clients, loading, addClient, updateClient, deleteClient, deleteClients }}>
      {children}
    </ClientContext.Provider>
  );
}

export function useClients() {
  const context = useContext(ClientContext);
  if (context === undefined) {
    throw new Error('useClients must be used within a ClientProvider');
  }
  return context;
}

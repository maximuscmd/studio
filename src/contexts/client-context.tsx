
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { collection, onSnapshot, query, orderBy, Timestamp, addDoc, updateDoc, deleteDoc, doc, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Client } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';

const CACHE_KEY = 'clientsCache';

interface ClientContextType {
  clients: Client[];
  loading: boolean;
  addClient: (newClient: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateClient: (clientId: string, updatedClient: Partial<Client>) => Promise<void>;
  deleteClient: (clientId: string) => Promise<void>;
  deleteClients: (clientIds: string[]) => Promise<void>;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

export function ClientProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    // 1. Load from localStorage first for instant UI
    try {
      const cachedClients = localStorage.getItem(CACHE_KEY);
      if (cachedClients) {
        setClients(JSON.parse(cachedClients));
      }
    } catch (error) {
      console.error("Failed to load clients from localStorage", error);
    } finally {
        setLoading(false); // Stop loading after cache is checked
    }

    // 2. Subscribe to Firebase for real-time data
    const clientsQuery = query(collection(db, 'clients'), orderBy('name', 'asc'));
    
    const unsubscribe = onSnapshot(clientsQuery, (querySnapshot) => {
        const clientsData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                // Ensure timestamps are handled correctly if they exist
                createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
                updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date(),
            } as Client;
        });
        setClients(clientsData);
        try {
            localStorage.setItem(CACHE_KEY, JSON.stringify(clientsData));
        } catch (error) {
            console.error("Failed to save clients to localStorage", error);
        }
        setLoading(false); // Ensure loading is off after getting fresh data
    }, (error) => {
        console.error("Error fetching clients:", error);
        toast({ title: "Error", description: "Could not fetch clients from cloud. Displaying cached data.", variant: "destructive" });
        setLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  const addClient = useCallback(async (clientData: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => {
    const optimisticId = `optimistic-${Date.now()}`;
    const optimisticClient: Client = {
      id: optimisticId,
      ...clientData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Optimistic UI update to local state and localStorage
    setClients(prevClients => {
        const newClients = [...prevClients, optimisticClient].sort((a, b) => a.name.localeCompare(b.name));
        localStorage.setItem(CACHE_KEY, JSON.stringify(newClients));
        return newClients;
    });

    try {
      const docRef = await addDoc(collection(db, "clients"), {
        ...clientData,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      // Replace optimistic data with real data once confirmed
      setClients(prevClients => {
        const finalClients = prevClients.map(c => c.id === optimisticId ? { ...c, id: docRef.id } : c);
        localStorage.setItem(CACHE_KEY, JSON.stringify(finalClients));
        return finalClients;
      });
    } catch (error) {
      console.error("Error adding client: ", error);
      toast({ title: "Error", description: "Failed to save client to cloud. Reverting changes.", variant: "destructive" });
      // Rollback on failure
      setClients(prevClients => {
          const revertedClients = prevClients.filter(c => c.id !== optimisticId);
          localStorage.setItem(CACHE_KEY, JSON.stringify(revertedClients));
          return revertedClients;
      });
    }
  }, [toast]);

  const updateClient = useCallback(async (clientId: string, clientData: Partial<Client>) => {
    const originalClients = [...clients];
    const optimisticClients = clients.map(c => c.id === clientId ? { ...c, ...clientData, updatedAt: new Date() } : c);
    
    // Optimistic UI update
    setClients(optimisticClients);
    localStorage.setItem(CACHE_KEY, JSON.stringify(optimisticClients));

    try {
      await updateDoc(doc(db, 'clients', clientId), {
        ...clientData,
        updatedAt: Timestamp.now(),
      });
    } catch (error) {
      console.error("Error updating client: ", error);
      toast({ title: "Error", description: "Failed to update client. Reverting changes.", variant: "destructive" });
      // Rollback
      setClients(originalClients);
      localStorage.setItem(CACHE_KEY, JSON.stringify(originalClients));
    }
  }, [clients, toast]);

  const deleteClient = useCallback(async (clientId: string) => {
    const originalClients = [...clients];
    const newClients = clients.filter(c => c.id !== clientId);

    // Optimistic UI update
    setClients(newClients);
    localStorage.setItem(CACHE_KEY, JSON.stringify(newClients));
    
    try {
      await deleteDoc(doc(db, 'clients', clientId));
    } catch (error) {
      console.error("Error deleting client: ", error);
      toast({ title: "Error", description: "Failed to delete client. Reverting changes.", variant: "destructive" });
      // Rollback
      setClients(originalClients);
      localStorage.setItem(CACHE_KEY, JSON.stringify(originalClients));
    }
  }, [clients, toast]);

  const deleteClients = useCallback(async (clientIds: string[]) => {
    const originalClients = [...clients];
    const newClients = clients.filter(c => !clientIds.includes(c.id));

    // Optimistic UI update
    setClients(newClients);
    localStorage.setItem(CACHE_KEY, JSON.stringify(newClients));

    try {
      const batch = writeBatch(db);
      clientIds.forEach(id => {
        batch.delete(doc(db, 'clients', id));
      });
      await batch.commit();
    } catch (error) {
      console.error("Error deleting clients: ", error);
      toast({ title: "Error", description: "Failed to delete selected clients. Reverting changes.", variant: "destructive" });
      // Rollback
      setClients(originalClients);
      localStorage.setItem(CACHE_KEY, JSON.stringify(originalClients));
    }
  }, [clients, toast]);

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


'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { collection, onSnapshot, query, orderBy, Timestamp, addDoc, updateDoc, deleteDoc, doc, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Client } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';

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
    const clientsQuery = query(collection(db, 'clients'), orderBy('name', 'asc'));
    
    const unsubscribe = onSnapshot(clientsQuery, (querySnapshot) => {
        const clientsData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data
            } as Client;
        });
        setClients(clientsData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching clients:", error);
        toast({ title: "Error", description: "Could not fetch clients.", variant: "destructive" });
        setLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  const addClient = useCallback(async (clientData: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => {
    const optimisticClient: Client = {
      id: `optimistic-${Date.now()}`,
      ...clientData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setClients(prevClients => [optimisticClient, ...prevClients].sort((a, b) => a.name.localeCompare(b.name)));

    try {
      await addDoc(collection(db, "clients"), {
        ...clientData,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
    } catch (error) {
      console.error("Error adding client: ", error);
      toast({ title: "Error", description: "Failed to save client.", variant: "destructive" });
      setClients(prevClients => prevClients.filter(c => c.id !== optimisticClient.id));
    }
  }, [toast]);

  const updateClient = useCallback(async (clientId: string, clientData: Partial<Client>) => {
    const originalClients = clients;
    const optimisticClients = clients.map(c => c.id === clientId ? { ...c, ...clientData, updatedAt: new Date() } : c);
    setClients(optimisticClients);

    try {
      await updateDoc(doc(db, 'clients', clientId), {
        ...clientData,
        updatedAt: Timestamp.now(),
      });
    } catch (error) {
      console.error("Error updating client: ", error);
      toast({ title: "Error", description: "Failed to update client.", variant: "destructive" });
      setClients(originalClients);
    }
  }, [clients, toast]);

  const deleteClient = useCallback(async (clientId: string) => {
    const originalClients = clients;
    setClients(prevClients => prevClients.filter(c => c.id !== clientId));

    try {
      await deleteDoc(doc(db, 'clients', clientId));
    } catch (error) {
      console.error("Error deleting client: ", error);
      toast({ title: "Error", description: "Failed to delete client.", variant: "destructive" });
      setClients(originalClients);
    }
  }, [clients, toast]);

  const deleteClients = useCallback(async (clientIds: string[]) => {
    const originalClients = clients;
    setClients(prevClients => prevClients.filter(c => !clientIds.includes(c.id)));

    try {
      const batch = writeBatch(db);
      clientIds.forEach(id => {
        batch.delete(doc(db, 'clients', id));
      });
      await batch.commit();
    } catch (error) {
      console.error("Error deleting clients: ", error);
      toast({ title: "Error", description: "Failed to delete selected clients.", variant: "destructive" });
      setClients(originalClients);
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

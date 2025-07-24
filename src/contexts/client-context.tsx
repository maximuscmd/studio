
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Client } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';

const LOCAL_STORAGE_KEY = 'clients';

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

  const loadClients = useCallback(() => {
    try {
      const storedClients = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (storedClients) {
        const parsedClients = JSON.parse(storedClients).map((c: any) => ({
          ...c,
          createdAt: new Date(c.createdAt),
          updatedAt: new Date(c.updatedAt),
        }));
        setClients(parsedClients.sort((a: Client, b: Client) => a.name.localeCompare(b.name)));
      }
    } catch (error) {
      console.error("Failed to load clients from localStorage", error);
      toast({ title: "Error", description: "Could not load local data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadClients();
    
    const handleStorageChange = (e: StorageEvent) => {
        if (e.key === LOCAL_STORAGE_KEY) {
            loadClients();
        }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
        window.removeEventListener('storage', handleStorageChange);
    };
  }, [loadClients]);

  const persistClients = (updatedClients: Client[]) => {
    const sortedClients = updatedClients.sort((a, b) => a.name.localeCompare(b.name));
    setClients(sortedClients);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sortedClients));
    // Dispatch a storage event to notify other tabs/windows
    window.dispatchEvent(new StorageEvent('storage', { key: LOCAL_STORAGE_KEY }));
  };

  const addClient = useCallback(async (clientData: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newClient: Client = {
        id: uuidv4(),
        ...clientData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const updatedClients = [...clients, newClient];
      persistClients(updatedClients);
    } catch (error) {
      console.error("Error adding client: ", error);
      toast({ title: "Error", description: "Failed to save client.", variant: "destructive" });
      throw error;
    }
  }, [clients, toast]);

  const updateClient = useCallback(async (clientId: string, clientData: Partial<Client>) => {
    try {
      const updatedClients = clients.map(c => 
        c.id === clientId 
          ? { ...c, ...clientData, updatedAt: new Date() } 
          : c
      );
      persistClients(updatedClients);
    } catch (error) {
      console.error("Error updating client: ", error);
      toast({ title: "Error", description: "Failed to update client.", variant: "destructive" });
      throw error;
    }
  }, [clients, toast]);

  const deleteClient = useCallback(async (clientId: string) => {
    try {
      const updatedClients = clients.filter(c => c.id !== clientId);
      persistClients(updatedClients);
    } catch (error) {
      console.error("Error deleting client: ", error);
      toast({ title: "Error", description: "Failed to delete client.", variant: "destructive" });
      throw error;
    }
  }, [clients, toast]);

  const deleteClients = useCallback(async (clientIds: string[]) => {
    try {
      const updatedClients = clients.filter(c => !clientIds.includes(c.id));
      persistClients(updatedClients);
    } catch (error) {
      console.error("Error deleting clients: ", error);
      toast({ title: "Error", description: "Failed to delete selected clients.", variant: "destructive" });
      throw error;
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

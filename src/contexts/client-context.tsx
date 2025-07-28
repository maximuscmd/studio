
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Client } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';

const CLIENTS_STORAGE_KEY = 'solna-clients';
const STORAGE_EVENT_KEY = 'solna-storage-changed';

interface ClientContextType {
  clients: Client[];
  loading: boolean;
  addClient: (newClient: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateClient: (clientId: string, updatedClient: Partial<Client>) => Promise<void>;
  deleteClient: (clientId: string) => Promise<void>;
  deleteClients: (clientIds: string[]) => Promise<void>;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

const triggerStorageUpdate = () => {
  window.dispatchEvent(new Event(STORAGE_EVENT_KEY));
};

export function ClientProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const loadClientsFromStorage = useCallback(() => {
    setLoading(true);
    try {
      const storedClients = localStorage.getItem(CLIENTS_STORAGE_KEY);
      if (storedClients) {
        setClients(JSON.parse(storedClients));
      }
    } catch (error) {
      console.error("Failed to load clients from localStorage", error);
      toast({ title: "Error", description: "Could not load client data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);
  
  useEffect(() => {
    loadClientsFromStorage();
    
    const handleStorageChange = () => {
      loadClientsFromStorage();
    };

    window.addEventListener(STORAGE_EVENT_KEY, handleStorageChange);
    return () => {
      window.removeEventListener(STORAGE_EVENT_KEY, handleStorageChange);
    };
  }, [loadClientsFromStorage]);


  const saveClientsToStorage = useCallback((updatedClients: Client[]) => {
    try {
      localStorage.setItem(CLIENTS_STORAGE_KEY, JSON.stringify(updatedClients));
      setClients(updatedClients);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Failed to save clients to localStorage", error);
      toast({ title: "Error", description: "Could not save client data.", variant: "destructive" });
    }
  }, [toast]);

  const addClient = useCallback(async (clientData: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newClient: Client = {
      ...clientData,
      id: uuidv4(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const updatedClients = [...clients, newClient].sort((a,b) => a.name.localeCompare(b.name));
    saveClientsToStorage(updatedClients);
  }, [clients, saveClientsToStorage]);

  const updateClient = useCallback(async (clientId: string, clientData: Partial<Client>) => {
    const updatedClients = clients.map(client => 
      client.id === clientId ? { ...client, ...clientData, updatedAt: new Date() } : client
    );
    saveClientsToStorage(updatedClients);
  }, [clients, saveClientsToStorage]);

  const deleteClient = useCallback(async (clientId: string) => {
    const updatedClients = clients.filter(c => c.id !== clientId);
    saveClientsToStorage(updatedClients);
  }, [clients, saveClientsToStorage]);

  const deleteClients = useCallback(async (clientIds: string[]) => {
    const updatedClients = clients.filter(c => !clientIds.includes(c.id));
    saveClientsToStorage(updatedClients);
  }, [clients, saveClientsToStorage]);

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

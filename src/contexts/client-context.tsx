
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Client } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { get, set, del, keys, clear, delMany } from 'idb-keyval';

const CLIENT_STORE_PREFIX = 'client-';
const CLIENT_STORAGE_EVENT = 'client-storage-changed';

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
    window.dispatchEvent(new Event(CLIENT_STORAGE_EVENT));
};

export function ClientProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const loadClients = useCallback(async () => {
    setLoading(true);
    try {
      const allKeys = await keys();
      const clientKeys = allKeys.filter(key => typeof key === 'string' && key.startsWith(CLIENT_STORE_PREFIX));

      const clientDataPromises = clientKeys.map(key => get(key as string));
      const storedClients = await Promise.all(clientDataPromises);

      const parsedClients = storedClients.filter(Boolean).map((c: any) => ({
        ...c,
        createdAt: new Date(c.createdAt),
        updatedAt: new Date(c.updatedAt),
      }));
      setClients(parsedClients.sort((a: Client, b: Client) => a.name.localeCompare(b.name)));
    } catch (error) {
      console.error("Failed to load clients from IndexedDB", error);
      toast({ title: "Error", description: "Could not load local data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadClients();
    
    const handleStorageChange = () => {
        loadClients();
    };

    window.addEventListener(CLIENT_STORAGE_EVENT, handleStorageChange);
    // Also listen to the standard storage event for cross-tab sync
    window.addEventListener('storage', (e) => {
      // A generic local storage change could be a restore operation
      if (e.key === 'companyBranding') { 
        handleStorageChange();
      }
    });

    return () => {
        window.removeEventListener(CLIENT_STORAGE_EVENT, handleStorageChange);
         window.removeEventListener('storage', (e) => {
            if (e.key === 'companyBranding') {
                handleStorageChange();
            }
        });
    };
  }, [loadClients]);

  const addClient = useCallback(async (clientData: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newClient: Client = {
        id: uuidv4(),
        ...clientData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      await set(`${CLIENT_STORE_PREFIX}${newClient.id}`, newClient);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Error adding client: ", error);
      toast({ title: "Error", description: "Failed to save client.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const updateClient = useCallback(async (clientId: string, clientData: Partial<Client>) => {
    try {
      let updatedClientObject: Client | null = null;
      const existingClient: Client | undefined = await get(`${CLIENT_STORE_PREFIX}${clientId}`);
      if(!existingClient) throw new Error("Client not found");
      
      updatedClientObject = { ...existingClient, ...clientData, updatedAt: new Date() };

      await set(`${CLIENT_STORE_PREFIX}${clientId}`, updatedClientObject);
      triggerStorageUpdate();
      
      const loggedInClientAuth = JSON.parse(sessionStorage.getItem('auth-client') || 'null');
      if (loggedInClientAuth && loggedInClientAuth.client.id === clientId && updatedClientObject) {
          const newContact = updatedClientObject.contactPersons?.find(cp => cp.username === loggedInClientAuth.contact.username);
          if(newContact) {
            const newAuthData = { client: updatedClientObject, contact: newContact };
            sessionStorage.setItem('auth-client', JSON.stringify(newAuthData));
          }
      }

    } catch (error) {
      console.error("Error updating client: ", error);
      toast({ title: "Error", description: "Failed to update client.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const deleteClient = useCallback(async (clientId: string) => {
    try {
      await del(`${CLIENT_STORE_PREFIX}${clientId}`);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Error deleting client: ", error);
      toast({ title: "Error", description: "Failed to delete client.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const deleteClients = useCallback(async (clientIds: string[]) => {
    try {
      const keysToDelete = clientIds.map(id => `${CLIENT_STORE_PREFIX}${id}`);
      await delMany(keysToDelete);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Error deleting clients: ", error);
      toast({ title: "Error", description: "Failed to delete selected clients.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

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

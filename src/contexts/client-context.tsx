
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Client } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';

const LOCAL_STORAGE_KEY = 'clients';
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

  const loadClients = useCallback(() => {
    setLoading(true);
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
    
    const handleStorageChange = () => {
        loadClients();
    };

    window.addEventListener(CLIENT_STORAGE_EVENT, handleStorageChange);
    // Also listen to the standard storage event for cross-tab sync
    window.addEventListener('storage', (e) => {
      if (e.key === LOCAL_STORAGE_KEY) {
        handleStorageChange();
      }
    });

    return () => {
        window.removeEventListener(CLIENT_STORAGE_EVENT, handleStorageChange);
        window.removeEventListener('storage', (e) => {
          if (e.key === LOCAL_STORAGE_KEY) {
            handleStorageChange();
          }
        });
    };
  }, [loadClients]);

  const persistClients = (updatedClients: Client[]) => {
    const sortedClients = updatedClients.sort((a, b) => a.name.localeCompare(b.name));
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sortedClients));
    setClients(sortedClients); // Update state locally before dispatching event
    triggerStorageUpdate(); // Dispatch event to notify other components/tabs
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
      let updatedClientObject: Client | null = null;
      const updatedClients = clients.map(c => {
        if (c.id === clientId) {
          updatedClientObject = { ...c, ...clientData, updatedAt: new Date() };
          return updatedClientObject;
        }
        return c;
      });
      persistClients(updatedClients);
      
      // Check if the update affects the currently logged-in client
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

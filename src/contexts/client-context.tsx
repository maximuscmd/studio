
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Client, ContactPerson } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { getDb } from '@/lib/firebase';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  onSnapshot, 
  Timestamp, 
  writeBatch,
  serverTimestamp
} from 'firebase/firestore';

interface ClientContextType {
  clients: Client[];
  loading: boolean;
  addClient: (newClient: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateClient: (clientId: string, updatedClient: Partial<Client>) => Promise<void>;
  deleteClient: (clientId: string) => Promise<void>;
  deleteClients: (clientIds: string[]) => Promise<void>;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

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

// Function to clean data before sending to Firestore
const sanitizeForFirestore = (data: Record<string, any>): Record<string, any> => {
  const sanitizedData: Record<string, any> = {};
  for (const key in data) {
    const value = data[key];
     if (value !== undefined) {
      sanitizedData[key] = value;
    }
  }
  // Convert any remaining undefined values to null, which Firestore accepts.
  for (const key in sanitizedData) {
    if (sanitizedData[key] === undefined) {
      sanitizedData[key] = null;
    } else if (typeof sanitizedData[key] === 'object' && sanitizedData[key] !== null && !Array.isArray(sanitizedData[key]) && !(sanitizedData[key] instanceof Date)) {
       if (key !== 'createdAt' && key !== 'updatedAt') { // Firestore timestamps are objects
         sanitizedData[key] = sanitizeForFirestore(sanitizedData[key]);
       }
    }
  }
  return sanitizedData;
};


export function ClientProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    setLoading(true);
    try {
      const db = getDb();
      const clientsCollection = collection(db, 'clients');
      const unsubscribe = onSnapshot(clientsCollection, (snapshot) => {
        const clientsData = snapshot.docs.map(doc => {
          const data = doc.data();
          const convertedData = convertTimestamps(data);
          return {
            id: doc.id,
            ...convertedData,
          } as Client;
        });
        setClients(clientsData.sort((a, b) => a.name.localeCompare(b.name)));
        setLoading(false);
      }, (error) => {
        console.error("Error fetching clients from Firestore: ", error);
        toast({ title: "Error", description: "Could not load client data from the cloud.", variant: "destructive" });
        setLoading(false);
      });

      return () => unsubscribe();
    } catch(e) {
        // This can happen if firebase is not initialized yet.
        // It will re-run once the config is available.
        setLoading(false);
    }
  }, [toast]);

  const addClient = useCallback(async (clientData: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => {
    const db = getDb();
    try {
      const sanitizedData = sanitizeForFirestore(clientData);
      
      const newClientForFirestore = {
        ...sanitizedData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      
      await addDoc(collection(db, 'clients'), newClientForFirestore);

    } catch (error) {
      console.error("Error adding client: ", error);
      toast({ title: "Error", description: "Failed to save client to the cloud.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const updateClient = useCallback(async (clientId: string, clientData: Partial<Client>) => {
    const db = getDb();
    try {
      const clientRef = doc(db, 'clients', clientId);
      
      const dataToUpdate = sanitizeForFirestore(clientData);
      
      await updateDoc(clientRef, {
        ...dataToUpdate,
        updatedAt: serverTimestamp(),
      });
      
      // Logic to update session storage if the logged-in user is affected
      const loggedInClientAuth = JSON.parse(sessionStorage.getItem('auth-client') || 'null');
      if (loggedInClientAuth && loggedInClientAuth.client.id === clientId) {
          const originalClient = clients.find(c => c.id === clientId);
          if (originalClient) {
            const updatedClientObject = { ...originalClient, ...clientData };
            const newContact = updatedClientObject.contactPersons?.find(cp => cp.username === loggedInClientAuth.contact.username);
            
            if(newContact) {
              const newAuthData = { client: updatedClientObject, contact: newContact };
              sessionStorage.setItem('auth-client', JSON.stringify(newAuthData));
            }
          }
      }

    } catch (error) {
      console.error("Error updating client: ", error);
      toast({ title: "Error", description: "Failed to update client in the cloud.", variant: "destructive" });
      throw error;
    }
  }, [toast, clients]);

  const deleteClient = useCallback(async (clientId: string) => {
    const db = getDb();
    try {
      await deleteDoc(doc(db, 'clients', clientId));
    } catch (error) {
      console.error("Error deleting client: ", error);
      toast({ title: "Error", description: "Failed to delete client from the cloud.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const deleteClients = useCallback(async (clientIds: string[]) => {
    const db = getDb();
    try {
      const batch = writeBatch(db);
      clientIds.forEach(id => {
        const clientRef = doc(db, 'clients', id);
        batch.delete(clientRef);
      });
      await batch.commit();
    } catch (error) {
      console.error("Error deleting clients: ", error);
      toast({ title: "Error", description: "Failed to delete selected clients from the cloud.", variant: "destructive" });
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

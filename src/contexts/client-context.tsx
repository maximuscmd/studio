
'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { collection, onSnapshot, query, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Client } from '@/lib/schema';

interface ClientContextType {
  clients: Client[];
  loading: boolean;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

export function ClientProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const clientsQuery = query(collection(db, 'clients'), orderBy('name', 'asc'));
    
    const unsubscribe = onSnapshot(clientsQuery, (querySnapshot) => {
        const clientsData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            const safeGetDate = (timestamp: any): Date | undefined => {
              if (timestamp instanceof Timestamp) return timestamp.toDate();
              // Handle potential server-side date strings if necessary, though Timestamp is standard
              if (typeof timestamp === 'string') return new Date(timestamp);
              return undefined;
            };

            return {
                id: doc.id,
                name: data.name || '',
                code: data.code || '',
                email: data.email || '',
                phone: data.phone || '',
                address: data.address || '',
                contactPersons: data.contactPersons || [],
                createdAt: safeGetDate(data.createdAt),
                updatedAt: safeGetDate(data.updatedAt),
            } as Client;
        });
        setClients(clientsData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching clients:", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <ClientContext.Provider value={{ clients, loading }}>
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

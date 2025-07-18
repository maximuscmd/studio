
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
    // Sort by name for a stable and predictable order.
    const clientsQuery = query(collection(db, 'clients'), orderBy('name', 'asc'));
    
    const unsubscribe = onSnapshot(clientsQuery, (querySnapshot) => {
        const clientsData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            // Safely convert timestamps, providing fallbacks for robustness
            const safeGetDate = (timestamp: any): Date | undefined => {
              if (timestamp instanceof Timestamp) {
                return timestamp.toDate();
              }
              // Handle cases where timestamp might be null or undefined initially
              return undefined;
            };

            return {
                id: doc.id,
                ...data,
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

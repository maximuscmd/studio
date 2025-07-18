
'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { collection, onSnapshot, query, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Engineer } from '@/lib/schema';

interface EngineerContextType {
  engineers: Engineer[];
  loading: boolean;
}

const EngineerContext = createContext<EngineerContextType | undefined>(undefined);

export function EngineerProvider({ children }: { children: ReactNode }) {
  const [engineers, setEngineers] = useState<Engineer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const engineersQuery = query(collection(db, 'engineers'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(engineersQuery, (querySnapshot) => {
        const engineersData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            // Safely convert timestamps, providing fallbacks for robustness
            const safeGetDate = (timestamp: any): Date | undefined => {
              if (timestamp instanceof Timestamp) {
                return timestamp.toDate();
              }
              return undefined;
            };
            return {
                id: doc.id,
                ...data,
                createdAt: safeGetDate(data.createdAt),
                updatedAt: safeGetDate(data.updatedAt),
            } as Engineer;
        });
        setEngineers(engineersData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching engineers:", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <EngineerContext.Provider value={{ engineers, loading }}>
      {children}
    </EngineerContext.Provider>
  );
}

export function useEngineers() {
  const context = useContext(EngineerContext);
  if (context === undefined) {
    throw new Error('useEngineers must be used within an EngineerProvider');
  }
  return context;
}


'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { collection, onSnapshot, query, orderBy, Timestamp, addDoc, updateDoc, deleteDoc, doc, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Engineer } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';

const CACHE_KEY = 'engineersCache';

interface EngineerContextType {
  engineers: Engineer[];
  loading: boolean;
  addEngineer: (newEngineer: Omit<Engineer, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateEngineer: (engineerId: string, updatedEngineer: Partial<Engineer>) => Promise<void>;
  deleteEngineer: (engineerId: string) => Promise<void>;
  deleteEngineers: (engineerIds: string[]) => Promise<void>;
}

const EngineerContext = createContext<EngineerContextType | undefined>(undefined);

export function EngineerProvider({ children }: { children: ReactNode }) {
  const [engineers, setEngineers] = useState<Engineer[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    // 1. Load from localStorage first for instant UI
    try {
      const cachedEngineers = localStorage.getItem(CACHE_KEY);
      if (cachedEngineers) {
        setEngineers(JSON.parse(cachedEngineers));
        setLoading(false); // Data is loaded from cache, no need for loading state.
      } else {
        setLoading(true); // No cache, so we are truly loading.
      }
    } catch (error) {
      console.error("Failed to load engineers from localStorage", error);
      setLoading(true); // If cache fails, we need to load from Firestore.
    }

    // 2. Subscribe to Firebase for real-time data
    const engineersQuery = query(
      collection(db, 'engineers'), 
      orderBy('firstName', 'asc'),
      orderBy('lastName', 'asc')
    );
    
    const unsubscribe = onSnapshot(engineersQuery, (querySnapshot) => {
        const engineersData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
                updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date(),
            } as Engineer;
        });
        setEngineers(engineersData);
        localStorage.setItem(CACHE_KEY, JSON.stringify(engineersData));
        setLoading(false);
    }, (error) => {
        console.error("Error fetching engineers:", error);
        toast({ title: "Error", description: "Could not fetch engineers from cloud. Displaying cached data.", variant: "destructive" });
        setLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  const addEngineer = useCallback(async (engineerData: Omit<Engineer, 'id' | 'createdAt' | 'updatedAt'>) => {
    const optimisticId = `optimistic-${Date.now()}`;
    const optimisticEngineer: Engineer = {
      id: optimisticId,
      ...engineerData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setEngineers(prev => {
        const newEngineers = [...prev, optimisticEngineer].sort((a, b) => (a.firstName + a.lastName).localeCompare(b.firstName + b.lastName));
        localStorage.setItem(CACHE_KEY, JSON.stringify(newEngineers));
        return newEngineers;
    });

    try {
      const docRef = await addDoc(collection(db, 'engineers'), {
        ...engineerData,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      setEngineers(prev => {
        const finalEngineers = prev.map(e => e.id === optimisticId ? { ...e, id: docRef.id } : e);
        localStorage.setItem(CACHE_KEY, JSON.stringify(finalEngineers));
        return finalEngineers;
      });
    } catch (error) {
      console.error("Error adding engineer:", error);
      toast({ title: "Error", description: "Failed to save engineer. Reverting changes.", variant: "destructive" });
      setEngineers(prev => {
          const revertedEngineers = prev.filter(e => e.id !== optimisticId);
          localStorage.setItem(CACHE_KEY, JSON.stringify(revertedEngineers));
          return revertedEngineers;
      });
      throw error;
    }
  }, [toast]);

  const updateEngineer = useCallback(async (engineerId: string, engineerData: Partial<Engineer>) => {
    const originalEngineers = [...engineers];
    const optimisticEngineers = engineers.map(e => e.id === engineerId ? { ...e, ...engineerData, updatedAt: new Date() } : e);
    
    setEngineers(optimisticEngineers);
    localStorage.setItem(CACHE_KEY, JSON.stringify(optimisticEngineers));

    try {
      await updateDoc(doc(db, 'engineers', engineerId), {
        ...engineerData,
        updatedAt: Timestamp.now(),
      });
    } catch (error) {
      console.error("Error updating engineer:", error);
      toast({ title: "Error", description: "Failed to update engineer. Reverting changes.", variant: "destructive" });
      setEngineers(originalEngineers);
      localStorage.setItem(CACHE_KEY, JSON.stringify(originalEngineers));
      throw error;
    }
  }, [engineers, toast]);

  const deleteEngineer = useCallback(async (engineerId: string) => {
    const originalEngineers = [...engineers];
    const newEngineers = engineers.filter(e => e.id !== engineerId);
    
    setEngineers(newEngineers);
    localStorage.setItem(CACHE_KEY, JSON.stringify(newEngineers));

    try {
      await deleteDoc(doc(db, 'engineers', engineerId));
    } catch (error) {
      console.error("Error deleting engineer:", error);
      toast({ title: "Error", description: "Failed to delete engineer. Reverting changes.", variant: "destructive" });
      setEngineers(originalEngineers);
      localStorage.setItem(CACHE_KEY, JSON.stringify(originalEngineers));
    }
  }, [engineers, toast]);

  const deleteEngineers = useCallback(async (engineerIds: string[]) => {
    const originalEngineers = [...engineers];
    const newEngineers = engineers.filter(e => !engineerIds.includes(e.id));
    
    setEngineers(newEngineers);
    localStorage.setItem(CACHE_KEY, JSON.stringify(newEngineers));

    try {
      const batch = writeBatch(db);
      engineerIds.forEach(id => {
        batch.delete(doc(db, 'engineers', id));
      });
      await batch.commit();
    } catch (error) {
      console.error("Error deleting engineers:", error);
      toast({ title: "Error", description: "Failed to delete selected engineers. Reverting changes.", variant: "destructive" });
      setEngineers(originalEngineers);
      localStorage.setItem(CACHE_KEY, JSON.stringify(originalEngineers));
    }
  }, [engineers, toast]);


  return (
    <EngineerContext.Provider value={{ engineers, loading, addEngineer, updateEngineer, deleteEngineer, deleteEngineers }}>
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

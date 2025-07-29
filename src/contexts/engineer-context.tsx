
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Engineer } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { collection, getDocs, addDoc, doc, updateDoc, deleteDoc, writeBatch, query, where, serverTimestamp, Timestamp } from 'firebase/firestore';
import { useSyncStatus } from './sync-status-context';

interface EngineerContextType {
  engineers: Engineer[];
  loading: boolean;
  addEngineer: (newEngineer: Omit<Engineer, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Engineer>;
  updateEngineer: (engineerId: string, updatedEngineer: Partial<Engineer>) => Promise<void>;
  deleteEngineer: (engineerId: string) => Promise<void>;
  deleteEngineers: (engineerIds: string[]) => Promise<void>;
}

const EngineerContext = createContext<EngineerContextType | undefined>(undefined);

export function EngineerProvider({ children }: { children: ReactNode }) {
  const [engineers, setEngineers] = useState<Engineer[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { setPendingWrites, decrementPendingWrites } = useSyncStatus();

  const fetchEngineers = useCallback(async () => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, "engineers"));
      const engineersData = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: (data.createdAt as Timestamp)?.toDate(),
          updatedAt: (data.updatedAt as Timestamp)?.toDate(),
        } as Engineer;
      });
      setEngineers(engineersData.sort((a,b) => (a.firstName + a.lastName).localeCompare(b.firstName + b.lastName)));
    } catch (error) {
      console.error("Error fetching engineers: ", error);
      toast({ title: "Error", description: "Could not load engineer data from Firestore.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchEngineers();
  }, [fetchEngineers]);

  const addEngineer = useCallback(async (engineerData: Omit<Engineer, 'id' | 'createdAt' | 'updatedAt'>): Promise<Engineer> => {
    setPendingWrites(prev => prev + 1);
    try {
      const q = query(collection(db, "engineers"), where("username", "==", engineerData.username));
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        toast({ title: "Error", description: "This username is already taken.", variant: "destructive" });
        throw new Error("Username already taken");
      }

      const docRef = await addDoc(collection(db, "engineers"), {
        ...engineerData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await fetchEngineers();
      return { ...engineerData, id: docRef.id, createdAt: new Date(), updatedAt: new Date() };
    } catch (error: any) {
      console.error("Error adding engineer: ", error);
      if (error.message !== "Username already taken") {
          toast({ title: "Error", description: "Could not add new engineer.", variant: "destructive" });
      }
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [fetchEngineers, toast, setPendingWrites, decrementPendingWrites]);

  const updateEngineer = useCallback(async (engineerId: string, engineerData: Partial<Engineer>) => {
    setPendingWrites(prev => prev + 1);
    try {
      if (engineerData.username) {
          const q = query(collection(db, "engineers"), where("username", "==", engineerData.username));
          const querySnapshot = await getDocs(q);
          const isUsernameTaken = querySnapshot.docs.some(doc => doc.id !== engineerId);
          if (isUsernameTaken) {
              toast({ title: "Error", description: "This username is already taken by another engineer.", variant: "destructive" });
              throw new Error("Username already taken");
          }
      }
      const engineerRef = doc(db, "engineers", engineerId);
      await updateDoc(engineerRef, {
        ...engineerData,
        updatedAt: serverTimestamp(),
      });
      await fetchEngineers();
    } catch (error: any) {
        if (error.message !== "Username already taken") {
            console.error("Error updating engineer: ", error);
            toast({ title: "Error", description: "Could not update engineer.", variant: "destructive" });
        }
        throw error;
    } finally {
        decrementPendingWrites();
    }
  }, [fetchEngineers, toast, setPendingWrites, decrementPendingWrites]);

  const deleteEngineer = useCallback(async (engineerId: string) => {
    setPendingWrites(prev => prev + 1);
    try {
      await deleteDoc(doc(db, "engineers", engineerId));
      await fetchEngineers();
    } catch (error) {
      console.error("Error deleting engineer: ", error);
      toast({ title: "Error", description: "Could not delete engineer.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [fetchEngineers, toast, setPendingWrites, decrementPendingWrites]);

  const deleteEngineers = useCallback(async (engineerIds: string[]) => {
    setPendingWrites(prev => prev + engineerIds.length);
    const batch = writeBatch(db);
    try {
      engineerIds.forEach(id => {
        const docRef = doc(db, "engineers", id);
        batch.delete(docRef);
      });
      await batch.commit();
      await fetchEngineers();
    } catch (error) {
      console.error("Error deleting engineers: ", error);
      toast({ title: "Error", description: "Could not delete selected engineers.", variant: "destructive" });
      throw error;
    } finally {
      engineerIds.forEach(() => decrementPendingWrites());
    }
  }, [fetchEngineers, toast, setPendingWrites, decrementPendingWrites]);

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

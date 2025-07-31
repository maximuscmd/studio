
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Engineer } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc, writeBatch, query, where, serverTimestamp, Timestamp, getDocs } from 'firebase/firestore';
import { useSyncStatus } from './sync-status-context';
import { useAuth } from './auth-context';

interface EngineerContextType {
  engineers: Engineer[];
  loading: boolean;
  addEngineer: (newEngineer: Omit<Engineer, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Engineer>;
  updateEngineer: (engineerId: string, updatedEngineer: Partial<Engineer>) => Promise<void>;
  deleteEngineer: (engineerId: string) => Promise<void>;
  deleteEngineers: (engineerIds: string[]) => Promise<void>;
}

const EngineerContext = createContext<EngineerContextType | undefined>(undefined);

const safeToDate = (timestamp: any): Date | undefined => {
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate();
  }
  if (timestamp instanceof Date) {
    return timestamp;
  }
  return undefined;
};

const defaultAdmin: Engineer = {
  id: 'default-admin',
  username: 'admin',
  firstName: 'System',
  lastName: 'Admin',
  securityCode: 'admin123',
  role: 'admin',
  createdAt: new Date(),
  updatedAt: new Date(),
};


export function EngineerProvider({ children }: { children: ReactNode }) {
  const [engineers, setEngineers] = useState<Engineer[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { setPendingWrites, decrementPendingWrites } = useSyncStatus();
  const { isAdmin } = useAuth();
  
  useEffect(() => {
    if (!db) {
        setEngineers([defaultAdmin]);
        setLoading(false);
        return;
    }
    
    const unsubscribe = onSnapshot(collection(db, "engineers"), 
      (querySnapshot) => {
        let engineersData = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            ...data,
            id: doc.id,
            createdAt: safeToDate(data.createdAt),
            updatedAt: safeToDate(data.updatedAt),
          } as Engineer;
        });

        // Always include the default admin in the list for login purposes.
        // It won't be displayed if another admin exists with the same username.
        const defaultAdminExists = engineersData.some(e => e.username === defaultAdmin.username);
        if (!defaultAdminExists) {
            engineersData.push(defaultAdmin);
        }

        setEngineers(engineersData.sort((a,b) => (a.firstName + a.lastName).localeCompare(b.firstName + b.lastName)));
        setLoading(false);
      }, 
      (error) => {
        console.error("Error fetching engineers: ", error);
        toast({ title: "Error", description: "Could not load engineer data. Using default.", variant: "destructive" });
        setEngineers([defaultAdmin]);
        setLoading(false);
      }
    );
    
    return () => unsubscribe();
  }, [toast, isAdmin]);

  const addEngineer = useCallback(async (engineerData: Omit<Engineer, 'id' | 'createdAt' | 'updatedAt'>): Promise<Engineer> => {
    if (!db) throw new Error("Firestore is not initialized.");
    
    const q = query(collection(db, "engineers"), where("username", "==", engineerData.username));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
        toast({ title: "Username Taken", description: `The username "${engineerData.username}" is already in use.`, variant: "destructive" });
        throw new Error("Username already taken");
    }

    setPendingWrites(prev => prev + 1);
    try {
      const docRef = await addDoc(collection(db, "engineers"), {
        ...engineerData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const newEngineer = { ...engineerData, id: docRef.id, createdAt: new Date(), updatedAt: new Date() } as Engineer;
      return newEngineer;
    } catch (error: any) {
      console.error("Error adding engineer: ", error);
      toast({ title: "Error", description: "Could not add new engineer.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);


  const updateEngineer = useCallback(async (engineerId: string, engineerData: Partial<Engineer>) => {
    if (!db) throw new Error("Firestore is not initialized.");
    
    if (engineerData.username) {
        const q = query(collection(db, "engineers"), where("username", "==", engineerData.username));
        const querySnapshot = await getDocs(q);
        const isUsernameTaken = querySnapshot.docs.some(doc => doc.id !== engineerId);
        if (isUsernameTaken) {
            toast({ title: "Username Taken", description: `The username "${engineerData.username}" is already in use.`, variant: "destructive" });
            throw new Error("Username already taken");
        }
    }

    setPendingWrites(prev => prev + 1);
    try {
      const engineerRef = doc(db, "engineers", engineerId);
      
      const updateData = { ...engineerData };
      delete updateData.createdAt;
      delete updateData.updatedAt;

      await updateDoc(engineerRef, {
        ...updateData,
        updatedAt: serverTimestamp(),
      });
    } catch (error: any) {
        if (error.message !== "Username already taken") {
            console.error("Error updating engineer: ", error);
            toast({ title: "Error", description: "Could not update engineer.", variant: "destructive" });
        }
        throw error;
    } finally {
        decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);

  const deleteEngineer = useCallback(async (engineerId: string) => {
    if (!db) throw new Error("Firestore is not initialized.");
    setPendingWrites(prev => prev + 1);
    try {
      await deleteDoc(doc(db, "engineers", engineerId));
    } catch (error) {
      console.error("Error deleting engineer: ", error);
      toast({ title: "Error", description: "Could not delete engineer.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);

  const deleteEngineers = useCallback(async (engineerIds: string[]) => {
    if (!db) throw new Error("Firestore is not initialized.");
    setPendingWrites(prev => prev + engineerIds.length);
    const batch = writeBatch(db);
    try {
      engineerIds.forEach(id => {
        const docRef = doc(db, "engineers", id);
        batch.delete(docRef);
      });
      await batch.commit();
    } catch (error) {
      console.error("Error deleting engineers: ", error);
      toast({ title: "Error", description: "Could not delete selected engineers.", variant: "destructive" });
      throw error;
    } finally {
      engineerIds.forEach(() => decrementPendingWrites());
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);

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

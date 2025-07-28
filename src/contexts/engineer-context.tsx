
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Engineer } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { getDb } from '@/lib/firebase';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  writeBatch,
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';

interface EngineerContextType {
  engineers: Engineer[];
  loading: boolean;
  addEngineer: (newEngineer: Omit<Engineer, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Engineer>;
  updateEngineer: (engineerId: string, updatedEngineer: Partial<Engineer>) => Promise<void>;
  deleteEngineer: (engineerId: string) => Promise<void>;
  deleteEngineers: (engineerIds: string[]) => Promise<void>;
}

const EngineerContext = createContext<EngineerContextType | undefined>(undefined);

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


export function EngineerProvider({ children }: { children: ReactNode }) {
  const [engineers, setEngineers] = useState<Engineer[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    setLoading(true);
    try {
      const db = getDb();
      const engineersCollection = collection(db, 'engineers');
      const unsubscribe = onSnapshot(engineersCollection, (snapshot) => {
        const engineersData = snapshot.docs.map(doc => {
          const data = doc.data();
          const convertedData = convertTimestamps(data);
          return {
            id: doc.id,
            ...convertedData,
          } as Engineer;
        });
        setEngineers(engineersData.sort((a, b) => (a.firstName + a.lastName).localeCompare(b.firstName + b.lastName)));
        setLoading(false);
      }, (error) => {
        console.error("Error fetching engineers from Firestore: ", error);
        toast({ title: "Error", description: "Could not load engineer data from the cloud.", variant: "destructive" });
        setLoading(false);
      });
      return () => unsubscribe();
    } catch(e) {
      setLoading(false);
    }
  }, [toast]);

  const addEngineer = useCallback(async (engineerData: Omit<Engineer, 'id' | 'createdAt' | 'updatedAt'>): Promise<Engineer> => {
    // Check for username uniqueness
    if (engineers.some(e => e.username && e.username.toLowerCase() === engineerData.username.toLowerCase())) {
        toast({ title: "Error", description: "This username is already taken.", variant: "destructive" });
        throw new Error("Username already taken");
    }
    
    try {
      const db = getDb();
      const dataToSave: Record<string, any> = {
        username: engineerData.username || '',
        firstName: engineerData.firstName || '',
        lastName: engineerData.lastName || '',
        companyName: engineerData.companyName || '',
        code: engineerData.code || '',
        email: engineerData.email || '',
        phone: engineerData.phone || '',
        address: engineerData.address || '',
        specialization: engineerData.specialization || '',
        securityCode: engineerData.securityCode || '',
        role: engineerData.role || 'engineer',
        domicile: engineerData.domicile || '',
        placeOfBirth: engineerData.placeOfBirth || '',
        dateOfBirth: engineerData.dateOfBirth || null,
        ktpPhoto: engineerData.ktpPhoto || '',
        profilePhoto: engineerData.profilePhoto || '',
      };
      
      const newEngineerForFirestore = {
        ...dataToSave,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      
      const docRef = await addDoc(collection(db, 'engineers'), newEngineerForFirestore);
      
      const newEngineer = {
        id: docRef.id,
        ...engineerData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      // Update local state immediately for better UX
      setEngineers(prev => [...prev, newEngineer].sort((a, b) => (a.firstName + a.lastName).localeCompare(b.firstName + b.lastName)));
      
      return newEngineer;

    } catch (error) {
      console.error("Error adding engineer: ", error);
      toast({ title: "Error", description: "Failed to save engineer.", variant: "destructive" });
      throw error;
    }
  }, [engineers, toast]);

  const updateEngineer = useCallback(async (engineerId: string, engineerData: Partial<Engineer>) => {
     // Check for username uniqueness if username is being changed
    if (engineerData.username && engineers.some(e => e.id !== engineerId && e.username && e.username.toLowerCase() === engineerData.username!.toLowerCase())) {
        toast({ title: "Error", description: "This username is already taken by another engineer.", variant: "destructive" });
        throw new Error("Username already taken");
    }

    try {
      const db = getDb();
      const engineerRef = doc(db, 'engineers', engineerId);
      
      const dataToUpdate: Record<string, any> = { ...engineerData };
      // Sanitize data before sending to Firestore
      for (const key in dataToUpdate) {
        if (dataToUpdate[key] === undefined) {
          dataToUpdate[key] = null;
        }
      }
      
      await updateDoc(engineerRef, {
        ...dataToUpdate,
        updatedAt: serverTimestamp(),
      });

       // Check if the update affects the currently logged-in user
      const loggedInTechnician = JSON.parse(sessionStorage.getItem('auth-technician') || 'null');
      if (loggedInTechnician && loggedInTechnician.id === engineerId) {
          const updatedEngineer = { ...loggedInTechnician, ...engineerData };
          sessionStorage.setItem('auth-technician', JSON.stringify(updatedEngineer));
      }

    } catch (error) {
      console.error("Error updating engineer: ", error);
      toast({ title: "Error", description: "Failed to update engineer.", variant: "destructive" });
      throw error;
    }
  }, [engineers, toast]);

  const deleteEngineer = useCallback(async (engineerId: string) => {
    const db = getDb();
    try {
      await deleteDoc(doc(db, 'engineers', engineerId));
    } catch (error) {
      console.error("Error deleting engineer: ", error);
      toast({ title: "Error", description: "Failed to delete engineer.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const deleteEngineers = useCallback(async (engineerIds: string[]) => {
    const db = getDb();
    try {
      const batch = writeBatch(db);
      engineerIds.forEach(id => {
        const engineerRef = doc(db, 'engineers', id);
        batch.delete(engineerRef);
      });
      await batch.commit();
    } catch (error) {
      console.error("Error deleting engineers: ", error);
      toast({ title: "Error", description: "Failed to delete selected engineers.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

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


'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Engineer } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { get, set, del, keys, delMany } from 'idb-keyval';

const ENGINEER_STORE_PREFIX = 'engineer-';
const ENGINEER_STORAGE_EVENT = 'engineer-storage-changed';

interface EngineerContextType {
  engineers: Engineer[];
  loading: boolean;
  addEngineer: (newEngineer: Omit<Engineer, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Engineer>;
  updateEngineer: (engineerId: string, updatedEngineer: Partial<Engineer>) => Promise<void>;
  deleteEngineer: (engineerId: string) => Promise<void>;
  deleteEngineers: (engineerIds: string[]) => Promise<void>;
}

const EngineerContext = createContext<EngineerContextType | undefined>(undefined);

const triggerStorageUpdate = () => {
    window.dispatchEvent(new Event(ENGINEER_STORAGE_EVENT));
};

export function EngineerProvider({ children }: { children: ReactNode }) {
  const [engineers, setEngineers] = useState<Engineer[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const loadEngineers = useCallback(async () => {
    setLoading(true);
    try {
      const allKeys = await keys();
      const engineerKeys = allKeys.filter(key => typeof key === 'string' && key.startsWith(ENGINEER_STORE_PREFIX));

      const engineerDataPromises = engineerKeys.map(key => get(key as string));
      const storedEngineers = await Promise.all(engineerDataPromises);
      
      const parsedEngineers = storedEngineers.filter(Boolean).map((e: any) => ({
        ...e,
        createdAt: e.createdAt ? new Date(e.createdAt) : new Date(),
        updatedAt: e.updatedAt ? new Date(e.updatedAt) : new Date(),
      }));

      setEngineers(parsedEngineers.sort((a: Engineer, b: Engineer) => (a.firstName + a.lastName).localeCompare(b.firstName + b.lastName)));

    } catch (error) {
      console.error("Failed to load engineers from IndexedDB", error);
      toast({ title: "Error", description: "Could not load local engineer data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadEngineers();

    const handleStorageChange = () => {
        loadEngineers();
    };

    window.addEventListener(ENGINEER_STORAGE_EVENT, handleStorageChange);
    return () => {
        window.removeEventListener(ENGINEER_STORAGE_EVENT, handleStorageChange);
    };
  }, [loadEngineers]);

  const addEngineer = useCallback(async (engineerData: Omit<Engineer, 'id' | 'createdAt' | 'updatedAt'>): Promise<Engineer> => {
    // Check for username uniqueness
    if (engineers.some(e => e.username && e.username.toLowerCase() === engineerData.username.toLowerCase())) {
        toast({ title: "Error", description: "This username is already taken.", variant: "destructive" });
        throw new Error("Username already taken");
    }
    
    try {
      const newEngineer: Engineer = {
        id: uuidv4(),
        ...engineerData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      await set(`${ENGINEER_STORE_PREFIX}${newEngineer.id}`, newEngineer);
      triggerStorageUpdate();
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
      const existingEngineer: Engineer | undefined = await get(`${ENGINEER_STORE_PREFIX}${engineerId}`);
      if (!existingEngineer) {
        throw new Error('Engineer not found');
      }
      
      const updatedEngineer: Engineer = {
        ...existingEngineer,
        ...engineerData,
        updatedAt: new Date(),
      };
      await set(`${ENGINEER_STORE_PREFIX}${engineerId}`, updatedEngineer);
      triggerStorageUpdate();

       // Check if the update affects the currently logged-in user
      const loggedInTechnician = JSON.parse(sessionStorage.getItem('auth-technician') || 'null');
      if (loggedInTechnician && loggedInTechnician.id === engineerId) {
          sessionStorage.setItem('auth-technician', JSON.stringify(updatedEngineer));
      }

    } catch (error) {
      console.error("Error updating engineer: ", error);
      toast({ title: "Error", description: "Failed to update engineer.", variant: "destructive" });
      throw error;
    }
  }, [engineers, toast]);

  const deleteEngineer = useCallback(async (engineerId: string) => {
    try {
      await del(`${ENGINEER_STORE_PREFIX}${engineerId}`);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Error deleting engineer: ", error);
      toast({ title: "Error", description: "Failed to delete engineer.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const deleteEngineers = useCallback(async (engineerIds: string[]) => {
    try {
      const keysToDelete = engineerIds.map(id => `${ENGINEER_STORE_PREFIX}${id}`);
      await delMany(keysToDelete);
      triggerStorageUpdate();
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

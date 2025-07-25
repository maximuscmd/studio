
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Engineer } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';

const LOCAL_STORAGE_KEY = 'engineers';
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

  const loadEngineers = useCallback(() => {
    setLoading(true);
    try {
      const storedEngineers = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (storedEngineers) {
        const parsedEngineers = JSON.parse(storedEngineers).map((e: any) => ({
          ...e,
          createdAt: new Date(e.createdAt),
          updatedAt: new Date(e.updatedAt),
        }));
        setEngineers(parsedEngineers.sort((a: Engineer, b: Engineer) => (a.firstName + a.lastName).localeCompare(b.firstName + b.lastName)));
      }
    } catch (error) {
      console.error("Failed to load engineers from localStorage", error);
      toast({ title: "Error", description: "Could not load local data.", variant: "destructive" });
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
    // Also listen to the standard storage event for cross-tab sync
    window.addEventListener('storage', (e) => {
        if (e.key === LOCAL_STORAGE_KEY) {
            handleStorageChange();
        }
    });

    return () => {
        window.removeEventListener(ENGINEER_STORAGE_EVENT, handleStorageChange);
        window.removeEventListener('storage', (e) => {
            if (e.key === LOCAL_STORAGE_KEY) {
                handleStorageChange();
            }
        });
    };
  }, [loadEngineers]);

  const persistEngineers = (updatedEngineers: Engineer[]) => {
    const sortedEngineers = updatedEngineers.sort((a, b) => 
      (a.firstName + a.lastName).localeCompare(b.firstName + b.lastName)
    );
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sortedEngineers));
    setEngineers(sortedEngineers);
    triggerStorageUpdate();
  };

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
      const updatedEngineers = [...engineers, newEngineer];
      persistEngineers(updatedEngineers);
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
      const updatedEngineers = engineers.map(e => 
        e.id === engineerId 
          ? { ...e, ...engineerData, updatedAt: new Date() } 
          : e
      );
      persistEngineers(updatedEngineers);
    } catch (error) {
      console.error("Error updating engineer: ", error);
      toast({ title: "Error", description: "Failed to update engineer.", variant: "destructive" });
      throw error;
    }
  }, [engineers, toast]);

  const deleteEngineer = useCallback(async (engineerId: string) => {
    try {
      const updatedEngineers = engineers.filter(e => e.id !== engineerId);
      persistEngineers(updatedEngineers);
    } catch (error) {
      console.error("Error deleting engineer: ", error);
      toast({ title: "Error", description: "Failed to delete engineer.", variant: "destructive" });
      throw error;
    }
  }, [engineers, toast]);

  const deleteEngineers = useCallback(async (engineerIds: string[]) => {
    try {
      const updatedEngineers = engineers.filter(e => !engineerIds.includes(e.id));
      persistEngineers(updatedEngineers);
    } catch (error) {
      console.error("Error deleting engineers: ", error);
      toast({ title: "Error", description: "Failed to delete selected engineers.", variant: "destructive" });
      throw error;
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

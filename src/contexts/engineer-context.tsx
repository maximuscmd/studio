
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Engineer } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';

const ENGINEERS_STORAGE_KEY = 'solna-engineers';
const STORAGE_EVENT_KEY = 'solna-storage-changed';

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
  window.dispatchEvent(new Event(STORAGE_EVENT_KEY));
};

export function EngineerProvider({ children }: { children: ReactNode }) {
  const [engineers, setEngineers] = useState<Engineer[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const loadEngineersFromStorage = useCallback(() => {
    setLoading(true);
    try {
      const storedEngineers = localStorage.getItem(ENGINEERS_STORAGE_KEY);
      if (storedEngineers) {
        setEngineers(JSON.parse(storedEngineers));
      }
    } catch (error) {
      console.error("Failed to load engineers from localStorage", error);
      toast({ title: "Error", description: "Could not load engineer data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadEngineersFromStorage();
    
    const handleStorageChange = () => {
        loadEngineersFromStorage();
    };

    window.addEventListener(STORAGE_EVENT_KEY, handleStorageChange);
    return () => {
      window.removeEventListener(STORAGE_EVENT_KEY, handleStorageChange);
    };
  }, [loadEngineersFromStorage]);

  const saveEngineersToStorage = useCallback((updatedEngineers: Engineer[]) => {
    try {
      localStorage.setItem(ENGINEERS_STORAGE_KEY, JSON.stringify(updatedEngineers));
      setEngineers(updatedEngineers);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Failed to save engineers to localStorage", error);
      toast({ title: "Error", description: "Could not save engineer data.", variant: "destructive" });
    }
  }, [toast]);

  const addEngineer = useCallback(async (engineerData: Omit<Engineer, 'id' | 'createdAt' | 'updatedAt'>): Promise<Engineer> => {
    if (engineerData.username && engineers.some(e => e.username && e.username.toLowerCase() === engineerData.username.toLowerCase())) {
      toast({ title: "Error", description: "This username is already taken.", variant: "destructive" });
      throw new Error("Username already taken");
    }
    
    const newEngineer: Engineer = {
      ...engineerData,
      id: uuidv4(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const updatedEngineers = [...engineers, newEngineer].sort((a,b) => (a.firstName + a.lastName).localeCompare(b.firstName + b.lastName));
    saveEngineersToStorage(updatedEngineers);
    return newEngineer;
  }, [engineers, saveEngineersToStorage, toast]);

  const updateEngineer = useCallback(async (engineerId: string, engineerData: Partial<Engineer>) => {
    if (engineerData.username && engineers.some(e => e.id !== engineerId && e.username && e.username.toLowerCase() === engineerData.username!.toLowerCase())) {
        toast({ title: "Error", description: "This username is already taken by another engineer.", variant: "destructive" });
        throw new Error("Username already taken");
    }
    const updatedEngineers = engineers.map(engineer => 
      engineer.id === engineerId ? { ...engineer, ...engineerData, updatedAt: new Date() } : engineer
    );
    saveEngineersToStorage(updatedEngineers);
  }, [engineers, saveEngineersToStorage, toast]);

  const deleteEngineer = useCallback(async (engineerId: string) => {
    const updatedEngineers = engineers.filter(e => e.id !== engineerId);
    saveEngineersToStorage(updatedEngineers);
  }, [engineers, saveEngineersToStorage]);

  const deleteEngineers = useCallback(async (engineerIds: string[]) => {
    const updatedEngineers = engineers.filter(e => !engineerIds.includes(e.id));
    saveEngineersToStorage(updatedEngineers);
  }, [engineers, saveEngineersToStorage]);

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

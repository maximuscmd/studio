
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Folder } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';

const FOLDERS_STORAGE_KEY = 'solna-folders';
const STORAGE_EVENT_KEY = 'solna-storage-changed';

interface FolderContextType {
  folders: Folder[];
  loading: boolean;
  addFolder: (folderName: string, parentId?: string | null) => Promise<Folder>;
  findOrCreateFolder: (folderName: string, parentId?: string | null) => Promise<string>;
  deleteFolder: (folderId: string) => Promise<void>;
  getFolderById: (folderId: string) => Folder | undefined;
}

const FolderContext = createContext<FolderContextType | undefined>(undefined);

const triggerStorageUpdate = () => {
  window.dispatchEvent(new Event(STORAGE_EVENT_KEY));
};

export function FolderProvider({ children }: { children: ReactNode }) {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  
  const loadFoldersFromStorage = useCallback(() => {
    setLoading(true);
    try {
      const storedFolders = localStorage.getItem(FOLDERS_STORAGE_KEY);
      if (storedFolders) {
        setFolders(JSON.parse(storedFolders).map((f: any) => ({ ...f, createdAt: new Date(f.createdAt) })));
      }
    } catch (error) {
      console.error("Failed to load folders from localStorage", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFoldersFromStorage();

    const handleStorageChange = () => {
      loadFoldersFromStorage();
    };

    window.addEventListener(STORAGE_EVENT_KEY, handleStorageChange);
    return () => {
      window.removeEventListener(STORAGE_EVENT_KEY, handleStorageChange);
    };
  }, [loadFoldersFromStorage]);

  const saveFoldersToStorage = useCallback((updatedFolders: Folder[]) => {
    try {
      localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(updatedFolders));
      setFolders(updatedFolders);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Failed to save folders to localStorage", error);
      toast({ title: "Error", description: "Could not save folder data.", variant: "destructive" });
    }
  }, [toast]);
  
  const addFolder = useCallback(async (name: string, parentId: string | null = null): Promise<Folder> => {
    const newFolder: Folder = {
      id: uuidv4(),
      name,
      parentId,
      createdAt: new Date(),
    };
    const updatedFolders = [...folders, newFolder].sort((a,b) => a.name.localeCompare(b.name));
    saveFoldersToStorage(updatedFolders);
    return newFolder;
  }, [folders, saveFoldersToStorage]);

  const findOrCreateFolder = useCallback(async (name: string, parentId: string | null = null): Promise<string> => {
    const existingFolder = folders.find(f => f.name === name && f.parentId === parentId);
    if (existingFolder) {
      return existingFolder.id;
    }
    const newFolder = await addFolder(name, parentId);
    toast({ title: 'Folder Created', description: `New archive folder "${name}" was created automatically.` });
    return newFolder.id;
  }, [folders, addFolder, toast]);

  const deleteFolder = useCallback(async (folderId: string) => {
    // This action now only needs to delete the folder itself.
    // Logic to un-file reports needs to be handled where reports are managed.
    const updatedFolders = folders.filter(f => f.id !== folderId);
    saveFoldersToStorage(updatedFolders);
    toast({ title: 'Folder Deleted', description: 'The folder has been deleted.' });
  }, [folders, saveFoldersToStorage, toast]);
  
  const getFolderById = useCallback((folderId: string) => {
    return folders.find(f => f.id === folderId);
  }, [folders]);

  return (
    <FolderContext.Provider value={{ folders, loading, addFolder, findOrCreateFolder, deleteFolder, getFolderById }}>
      {children}
    </FolderContext.Provider>
  );
}

export function useFolders() {
  const context = useContext(FolderContext);
  if (context === undefined) {
    throw new Error('useFolders must be used within a FolderProvider');
  }
  return context;
}

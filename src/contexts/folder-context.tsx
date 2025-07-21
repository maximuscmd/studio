
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Folder } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { get, set, del, keys } from 'idb-keyval';
import { useReports } from './report-context';

const FOLDER_STORE_PREFIX = 'folder-';

interface FolderContextType {
  folders: Folder[];
  loading: boolean;
  addFolder: (folderName: string, parentId?: string | null) => Promise<void>;
  deleteFolder: (folderId: string) => Promise<void>;
  getFolderById: (folderId: string) => Folder | undefined;
}

const FolderContext = createContext<FolderContextType | undefined>(undefined);

export function FolderProvider({ children }: { children: ReactNode }) {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const reportContext = useReports();

  const fetchFolders = useCallback(async () => {
    setLoading(true);
    try {
      const folderKeys = await keys();
      const folderDataPromises = folderKeys
        .filter(key => typeof key === 'string' && key.startsWith(FOLDER_STORE_PREFIX))
        .map(key => get(key as string));
      
      const storedFolders = await Promise.all(folderDataPromises);
      
      const parsedFolders = storedFolders.map((f: any) => ({
        ...f,
        createdAt: f.createdAt ? new Date(f.createdAt) : new Date(),
      }));

      const sortedFolders = parsedFolders.sort((a, b) => a.name.localeCompare(b.name));
      setFolders(sortedFolders);

    } catch (error) {
      console.error("Failed to load folders from IndexedDB", error);
      toast({ title: "Error", description: "Could not load folder data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchFolders();
  }, [fetchFolders]);

  const addFolder = useCallback(async (name: string, parentId: string | null = null) => {
    const newFolder: Folder = {
      id: uuidv4(),
      name,
      parentId,
      createdAt: new Date(),
    };
    try {
      await set(`${FOLDER_STORE_PREFIX}${newFolder.id}`, newFolder);
      await fetchFolders();
      toast({ title: 'Folder Created', description: `Folder "${name}" has been created.` });
    } catch (error) {
      console.error("Error adding folder: ", error);
      toast({ title: "Error", description: "Failed to create folder.", variant: "destructive" });
      throw error;
    }
  }, [fetchFolders, toast]);

  const deleteFolder = useCallback(async (folderId: string) => {
    try {
      // First, find all reports in this folder and unset their folderId
      if (reportContext) {
        const reportsToUpdate = reportContext.reports.filter(r => r.folderId === folderId);
        for (const report of reportsToUpdate) {
            const { id, ...reportFormData } = { ...report, folderId: undefined };
            await reportContext.updateReport(id, reportFormData);
        }
      }
      
      // Then, delete the folder
      await del(`${FOLDER_STORE_PREFIX}${folderId}`);
      await fetchFolders();
      toast({ title: 'Folder Deleted', description: 'The folder has been deleted. Reports inside have been un-filed.' });
    } catch (error) {
      console.error("Error deleting folder: ", error);
      toast({ title: "Error", description: "Failed to delete folder.", variant: "destructive" });
      throw error;
    }
  }, [fetchFolders, toast, reportContext]);
  
  const getFolderById = useCallback((folderId: string) => {
    return folders.find(f => f.id === folderId);
  }, [folders]);

  return (
    <FolderContext.Provider value={{ folders, loading, addFolder, deleteFolder, getFolderById }}>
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

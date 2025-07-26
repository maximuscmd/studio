
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Folder } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { get, set, del, keys } from 'idb-keyval';
import { useReports } from './report-context';
import { useExpenseReports } from './expense-report-context';
import { usePdfArchive } from './pdf-archive-context';

const FOLDER_STORE_PREFIX = 'folder-';
const FOLDER_STORAGE_EVENT = 'folder-storage-changed';

interface FolderContextType {
  folders: Folder[];
  loading: boolean;
  addFolder: (folderName: string, parentId?: string | null) => Promise<Folder>;
  findOrCreateFolder: (folderName: string, parentId?: string | null) => Promise<string>;
  deleteFolder: (folderId: string) => Promise<void>;
  getFolderById: (folderId: string) => Folder | undefined;
}

const FolderContext = createContext<FolderContextType | undefined>(undefined);

// Helper to safely get a context, returns null if not in a provider
const useSafeContext = <T,>(context: React.Context<T | undefined>): T | null => {
  try {
    // This will throw an error if the context is used outside its provider,
    // which is what we want to catch.
    const ctx = useContext(context);
    return ctx || null;
  } catch (e) {
    // This can happen if the context provider is not an ancestor
    return null;
  }
};

const triggerStorageUpdate = () => {
    window.dispatchEvent(new Event(FOLDER_STORAGE_EVENT));
};

export function FolderProvider({ children }: { children: ReactNode }) {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  // Safely get contexts. They will be null if the provider is not present.
  const reportContext = useSafeContext(useReports.__Context);
  const expenseReportContext = useSafeContext(useExpenseReports.__Context);
  const pdfArchiveContext = useSafeContext(usePdfArchive.__Context);


  const fetchFolders = useCallback(async () => {
    setLoading(true);
    try {
      const allKeys = await keys();
      const folderKeys = allKeys.filter(key => typeof key === 'string' && key.startsWith(FOLDER_STORE_PREFIX));
      
      const folderDataPromises = folderKeys.map(key => get(key as string));
      
      const storedFolders = await Promise.all(folderDataPromises);
      
      const parsedFolders = storedFolders.filter(Boolean).map((f: any) => ({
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

    const handleStorageChange = () => {
        fetchFolders();
    };

    window.addEventListener(FOLDER_STORAGE_EVENT, handleStorageChange);
    return () => {
        window.removeEventListener(FOLDER_STORAGE_EVENT, handleStorageChange);
    };
  }, [fetchFolders]);

  const addFolder = useCallback(async (name: string, parentId: string | null = null): Promise<Folder> => {
    const newFolder: Folder = {
      id: uuidv4(),
      name,
      parentId,
      createdAt: new Date(),
    };
    try {
      await set(`${FOLDER_STORE_PREFIX}${newFolder.id}`, newFolder);
      triggerStorageUpdate();
      return newFolder;
    } catch (error) {
      console.error("Error adding folder: ", error);
      toast({ title: "Error", description: "Failed to create folder.", variant: "destructive" });
      throw error;
    }
  }, [toast]);
  
  const findOrCreateFolder = useCallback(async (name: string, parentId: string | null = null): Promise<string> => {
    const existingFolder = folders.find(f => f.name.toLowerCase() === name.toLowerCase() && f.parentId === parentId);
    if (existingFolder) {
      return existingFolder.id;
    }
    const newFolder = await addFolder(name, parentId);
    toast({ title: 'Folder Created', description: `New archive folder "${name}" was created automatically.` });
    return newFolder.id;
  }, [folders, addFolder, toast]);

  const deleteFolder = useCallback(async (folderId: string) => {
    try {
      // Un-file reports from "Report Data" if context is available
      if (reportContext) {
        const reportsToUpdate = reportContext.reports.filter(r => r.folderId === folderId);
        for (const report of reportsToUpdate) {
            await reportContext.updateReport(report.id, { folderId: undefined });
        }
      }

      // Un-file reports from "Expense Report" if context is available
      if (expenseReportContext) {
        const expenseReportsToUpdate = expenseReportContext.reports.filter(r => r.folderId === folderId);
         for (const report of expenseReportsToUpdate) {
            await expenseReportContext.updateReport(report.id, { folderId: undefined });
        }
      }
      
      // Un-file PDFs from "PDF Archive" if context is available
      if (pdfArchiveContext) {
        const pdfsToUpdate = pdfArchiveContext.pdfs.filter(p => p.folderId === folderId);
        for (const pdf of pdfsToUpdate) {
            await pdfArchiveContext.updatePdf(pdf.id, { folderId: undefined });
        }
      }
      
      // Then, delete the folder
      await del(`${FOLDER_STORE_PREFIX}${folderId}`);
      triggerStorageUpdate();
      toast({ title: 'Folder Deleted', description: 'The folder has been deleted. Items inside have been un-filed.' });
    } catch (error) {
      console.error("Error deleting folder: ", error);
      toast({ title: "Error", description: "Failed to delete folder.", variant: "destructive" });
      throw error;
    }
  }, [toast, reportContext, expenseReportContext, pdfArchiveContext]);
  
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
// Expose the context for safe consumption
useFolders.__Context = FolderContext;


'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Folder } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { 
  collection, 
  addDoc, 
  deleteDoc, 
  doc, 
  onSnapshot,
  query,
  where,
  getDocs,
  writeBatch,
  Timestamp
} from 'firebase/firestore';
import { useReports } from './report-context';
import { useExpenseReports } from './expense-report-context';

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
    const ctx = useContext(context);
    return ctx || null;
  } catch (e) {
    return null;
  }
};

export function FolderProvider({ children }: { children: ReactNode }) {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const reportContext = useSafeContext(useReports.__Context);
  const expenseReportContext = useSafeContext(useExpenseReports.__Context);

  useEffect(() => {
    setLoading(true);
    const foldersCollection = collection(db, 'folders');
    const unsubscribe = onSnapshot(foldersCollection, (snapshot) => {
      const foldersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: (doc.data().createdAt as Timestamp).toDate(),
      } as Folder));
      setFolders(foldersData.sort((a, b) => a.name.localeCompare(b.name)));
      setLoading(false);
    }, (error) => {
      console.error("Error fetching folders from Firestore: ", error);
      toast({ title: "Error", description: "Could not load folder data.", variant: "destructive" });
      setLoading(false);
    });
    return () => unsubscribe();
  }, [toast]);

  const addFolder = useCallback(async (name: string, parentId: string | null = null): Promise<Folder> => {
    try {
      const newFolderData = {
        name,
        parentId,
        createdAt: Timestamp.now(),
      };
      const docRef = await addDoc(collection(db, 'folders'), newFolderData);
      return { id: docRef.id, ...newFolderData, createdAt: newFolderData.createdAt.toDate() };
    } catch (error) {
      console.error("Error adding folder: ", error);
      toast({ title: "Error", description: "Failed to create folder.", variant: "destructive" });
      throw error;
    }
  }, [toast]);
  
  const findOrCreateFolder = useCallback(async (name: string, parentId: string | null = null): Promise<string> => {
    const foldersCollection = collection(db, 'folders');
    const q = query(foldersCollection, where("name", "==", name), where("parentId", "==", parentId));
    
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
      return querySnapshot.docs[0].id;
    }
    
    const newFolder = await addFolder(name, parentId);
    toast({ title: 'Folder Created', description: `New archive folder "${name}" was created automatically.` });
    return newFolder.id;
  }, [addFolder, toast]);

  const deleteFolder = useCallback(async (folderId: string) => {
    const batch = writeBatch(db);
    try {
      // Un-file job reports
      if (reportContext) {
        const reportsQuery = query(collection(db, 'reports'), where('folderId', '==', folderId));
        const reportsSnapshot = await getDocs(reportsQuery);
        reportsSnapshot.forEach(doc => {
          batch.update(doc.ref, { folderId: null });
        });
      }

      // Un-file expense reports
      if (expenseReportContext) {
        const expenseReportsQuery = query(collection(db, 'expense-reports'), where('folderId', '==', folderId));
        const expenseReportsSnapshot = await getDocs(expenseReportsQuery);
        expenseReportsSnapshot.forEach(doc => {
          batch.update(doc.ref, { folderId: null });
        });
      }
      
      // Delete the folder itself
      const folderRef = doc(db, 'folders', folderId);
      batch.delete(folderRef);

      await batch.commit();
      
      toast({ title: 'Folder Deleted', description: 'The folder has been deleted. Items inside have been un-filed.' });
    } catch (error) {
      console.error("Error deleting folder: ", error);
      toast({ title: "Error", description: "Failed to delete folder and its contents.", variant: "destructive" });
      throw error;
    }
  }, [toast, reportContext, expenseReportContext]);
  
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

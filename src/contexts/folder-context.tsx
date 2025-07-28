
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Folder } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { getDb } from '@/lib/firebase';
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
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';

interface FolderContextType {
  folders: Folder[];
  loading: boolean;
  addFolder: (folderName: string, parentId?: string | null) => Promise<Folder>;
  findOrCreateFolder: (folderName: string, parentId?: string | null) => Promise<string>;
  deleteFolder: (folderId: string) => Promise<void>;
  getFolderById: (folderId: string) => Folder | undefined;
}

const FolderContext = createContext<FolderContextType | undefined>(undefined);

export function FolderProvider({ children }: { children: ReactNode }) {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    setLoading(true);
    try {
      const db = getDb();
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
    } catch(e) {
      setLoading(false);
    }
  }, [toast]);

  const addFolder = useCallback(async (name: string, parentId: string | null = null): Promise<Folder> => {
    const db = getDb();
    try {
      const newFolderData = {
        name,
        parentId,
        createdAt: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, 'folders'), newFolderData);
      
      const createdAtDate = new Date(); // Approximate client date, actual date is on server
      return { id: docRef.id, name, parentId, createdAt: createdAtDate };

    } catch (error) {
      console.error("Error adding folder: ", error);
      toast({ title: "Error", description: "Failed to create folder.", variant: "destructive" });
      throw error;
    }
  }, [toast]);
  
  const findOrCreateFolder = useCallback(async (name: string, parentId: string | null = null): Promise<string> => {
    const db = getDb();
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
    const db = getDb();
    const batch = writeBatch(db);
    try {
      // Find reports and expense reports in the folder to un-file them.
      const reportsQuery = query(collection(db, 'reports'), where('folderId', '==', folderId));
      const reportsSnapshot = await getDocs(reportsQuery);
      reportsSnapshot.forEach(doc => {
        batch.update(doc.ref, { folderId: null });
      });

      const expenseReportsQuery = query(collection(db, 'expense-reports'), where('folderId', '==', folderId));
      const expenseReportsSnapshot = await getDocs(expenseReportsQuery);
      expenseReportsSnapshot.forEach(doc => {
        batch.update(doc.ref, { folderId: null });
      });
      
      const folderRef = doc(db, 'folders', folderId);
      batch.delete(folderRef);

      await batch.commit();
      
      toast({ title: 'Folder Deleted', description: 'The folder has been deleted. Items inside have been un-filed.' });
    } catch (error) {
      console.error("Error deleting folder: ", error);
      toast({ title: "Error", description: "Failed to delete folder and its contents.", variant: "destructive" });
      throw error;
    }
  }, [toast]);
  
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

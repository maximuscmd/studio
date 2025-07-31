
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Folder } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, addDoc, doc, deleteDoc, serverTimestamp, Timestamp, query, where, getDocs } from 'firebase/firestore';
import { useSyncStatus } from './sync-status-context';
import { useAuth } from './auth-context';

interface FolderContextType {
  folders: Folder[];
  loading: boolean;
  addFolder: (folderName: string, parentId?: string | null) => Promise<Folder>;
  findOrCreateFolder: (folderName: string, parentId?: string | null) => Promise<string>;
  deleteFolder: (folderId: string) => Promise<void>;
  getFolderById: (folderId: string) => Folder | undefined;
}

const FolderContext = createContext<FolderContextType | undefined>(undefined);

const safeToDate = (timestamp: any): Date | undefined => {
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate();
  }
  if (timestamp instanceof Date) {
    return timestamp;
  }
  return undefined;
};

export function FolderProvider({ children }: { children: ReactNode }) {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { setPendingWrites, decrementPendingWrites } = useSyncStatus();
  const { authenticatedTechnician, loading: authLoading } = useAuth();
  
  const organizationId = authenticatedTechnician?.organizationId;

  useEffect(() => {
    if (authLoading || !db || !organizationId) {
        setFolders([]);
        setLoading(false);
        return;
    }
    
    setLoading(true);
    const q = query(collection(db, "folders"), where("organizationId", "==", organizationId));

    const unsubscribe = onSnapshot(q,
      (querySnapshot) => {
        const foldersData = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            ...data,
            id: doc.id,
            createdAt: safeToDate(data.createdAt),
          } as Folder;
        });
        setFolders(foldersData.sort((a,b) => a.name.localeCompare(b.name)));
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching folders: ", error);
        toast({ title: "Error", description: "Could not load folder data. Check permissions.", variant: "destructive" });
        setLoading(false);
      }
    );
    
    return () => unsubscribe();
  }, [toast, authLoading, organizationId]);

  const addFolder = useCallback(async (name: string, parentId: string | null = null): Promise<Folder> => {
    if (!db || !organizationId) throw new Error("Firestore is not initialized or user is not in an organization.");
    setPendingWrites(prev => prev + 1);
    try {
      const docRef = await addDoc(collection(db, "folders"), {
        name,
        parentId,
        organizationId,
        createdAt: serverTimestamp(),
      });
      return { id: docRef.id, name, parentId, createdAt: new Date(), organizationId };
    } catch (error) {
      console.error("Error adding folder: ", error);
      toast({ title: "Error", description: "Could not add new folder.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites, organizationId]);

  const findOrCreateFolder = useCallback(async (name: string, parentId: string | null = null): Promise<string> => {
    if (!db || !organizationId) throw new Error("Firestore is not initialized or user is not in an organization.");
    const q = query(
      collection(db, "folders"),
      where("name", "==", name),
      where("parentId", "==", parentId),
      where("organizationId", "==", organizationId)
    );
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      return querySnapshot.docs[0].id;
    } else {
      const newFolder = await addFolder(name, parentId);
      toast({ title: 'Folder Created', description: `New archive folder "${name}" was created automatically.` });
      return newFolder.id;
    }
  }, [addFolder, toast, organizationId]);

  const deleteFolder = useCallback(async (folderId: string) => {
    if (!db) throw new Error("Firestore is not initialized.");
    setPendingWrites(prev => prev + 1);
    try {
      await deleteDoc(doc(db, "folders", folderId));
    } catch (error) {
      console.error("Error deleting folder: ", error);
      toast({ title: "Error", description: "Could not delete folder.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);
  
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

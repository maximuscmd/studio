
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { ArchivedPdf } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { get, set, del, keys, delMany } from 'idb-keyval';

const PDF_STORE_PREFIX = 'archived-pdf-';
const PDF_STORAGE_EVENT = 'pdf-storage-changed';

interface PdfArchiveContextType {
  pdfs: ArchivedPdf[];
  loading: boolean;
  addPdf: (newPdfData: Omit<ArchivedPdf, 'id' | 'createdAt'>) => Promise<ArchivedPdf>;
  updatePdf: (pdfId: string, updatedPdfData: Partial<ArchivedPdf>) => Promise<void>;
  deletePdf: (pdfId: string) => Promise<void>;
  deletePdfs: (pdfIds: string[]) => Promise<void>;
}

const PdfArchiveContext = createContext<PdfArchiveContextType | undefined>(undefined);

const triggerStorageUpdate = () => {
    window.dispatchEvent(new Event(PDF_STORAGE_EVENT));
};

export function PdfArchiveProvider({ children }: { children: ReactNode }) {
  const [pdfs, setPdfs] = useState<ArchivedPdf[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchPdfs = useCallback(async () => {
    setLoading(true);
    try {
      const allKeys = await keys();
      const pdfKeys = allKeys.filter(key => typeof key === 'string' && key.startsWith(PDF_STORE_PREFIX));
      
      const pdfDataPromises = pdfKeys.map(key => get(key as string));
      
      const storedPdfs = await Promise.all(pdfDataPromises);
      
      const parsedPdfs = storedPdfs.filter(Boolean).map((p: any) => ({
        ...p,
        createdAt: p.createdAt ? new Date(p.createdAt) : new Date(),
      }));

      const sortedPdfs = parsedPdfs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setPdfs(sortedPdfs);

    } catch (error) {
      console.error("Failed to load PDFs from IndexedDB", error);
      toast({ title: "Error", description: "Could not load PDF archive data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchPdfs();
    
    const handleStorageChange = () => {
        fetchPdfs();
    };

    window.addEventListener(PDF_STORAGE_EVENT, handleStorageChange);
    return () => {
        window.removeEventListener(PDF_STORAGE_EVENT, handleStorageChange);
    };
  }, [fetchPdfs]);

  const addPdf = useCallback(async (pdfData: Omit<ArchivedPdf, 'id' | 'createdAt'>): Promise<ArchivedPdf> => {
    const newPdf: ArchivedPdf = {
      ...pdfData,
      id: uuidv4(),
      createdAt: new Date(),
    };
    try {
      await set(`${PDF_STORE_PREFIX}${newPdf.id}`, newPdf);
      triggerStorageUpdate();
      return newPdf;
    } catch (error) {
      console.error("Error adding PDF: ", error);
      toast({ title: "Error", description: "Failed to save PDF.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const updatePdf = useCallback(async (pdfId: string, pdfData: Partial<ArchivedPdf>) => {
    try {
      const existingPdf = await get(`${PDF_STORE_PREFIX}${pdfId}`);
      if (!existingPdf) throw new Error("PDF not found");
      const updatedPdf = { ...existingPdf, ...pdfData };
      await set(`${PDF_STORE_PREFIX}${pdfId}`, updatedPdf);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Error updating PDF: ", error);
      toast({ title: "Error", description: "Failed to update PDF.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const deletePdf = useCallback(async (pdfId: string) => {
    try {
      await del(`${PDF_STORE_PREFIX}${pdfId}`);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Error deleting PDF: ", error);
      toast({ title: "Error", description: "Failed to delete PDF.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const deletePdfs = useCallback(async (pdfIds: string[]) => {
    try {
      const keysToDelete = pdfIds.map(id => `${PDF_STORE_PREFIX}${id}`);
      await delMany(keysToDelete);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Error deleting PDFs: ", error);
      toast({ title: "Error", description: "Failed to delete PDFs.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  return (
    <PdfArchiveContext.Provider value={{ pdfs, loading, addPdf, updatePdf, deletePdf, deletePdfs }}>
      {children}
    </PdfArchiveContext.Provider>
  );
}

export function usePdfArchive() {
  const context = useContext(PdfArchiveContext);
  if (context === undefined) {
    throw new Error('usePdfArchive must be used within a PdfArchiveProvider');
  }
  return context;
}

// Expose the context for safe consumption by other contexts
usePdfArchive.__Context = PdfArchiveContext;

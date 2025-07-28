
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Report, ReportFormData } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { getDb } from '@/lib/firebase';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  onSnapshot,
  writeBatch,
  query,
  where,
  getDocs,
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';

interface ReportContextType {
  reports: Report[];
  loading: boolean;
  addReport: (newReport: ReportFormData) => Promise<string>;
  updateReport: (reportId: string, updatedReport: Partial<ReportFormData>) => Promise<void>;
  deleteReport: (reportId: string) => Promise<void>;
  deleteReports: (reportIds: string[]) => Promise<void>;
  setReportArchived: (reportId: string, isArchived: boolean, folderId?: string | null) => Promise<void>;
}

const ReportContext = createContext<ReportContextType | undefined>(undefined);

const convertTimestamps = (data: any): any => {
  if (data instanceof Timestamp) {
    return data.toDate();
  }
  if (Array.isArray(data)) {
    return data.map(convertTimestamps);
  }
  if (data !== null && typeof data === 'object') {
    const newObj: { [key: string]: any } = {};
    for (const key in data) {
      newObj[key] = convertTimestamps(data[key]);
    }
    return newObj;
  }
  return data;
};

export function ReportProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    setLoading(true);
    try {
      const db = getDb();
      const reportsCollection = collection(db, 'reports');
      const unsubscribe = onSnapshot(reportsCollection, (snapshot) => {
        const reportsData = snapshot.docs.map(doc => {
          const data = doc.data();
          // Deep conversion of all Timestamps to Dates
          const convertedData = convertTimestamps(data);
          return {
            id: doc.id,
            ...convertedData,
          } as Report;
        });
        setReports(reportsData.sort((a, b) => b.date.getTime() - a.date.getTime()));
        setLoading(false);
      }, (error) => {
        console.error("Error fetching reports from Firestore: ", error);
        toast({ title: "Error", description: "Could not load report data from the cloud.", variant: "destructive" });
        setLoading(false);
      });

      return () => unsubscribe();
    } catch(e) {
      setLoading(false);
    }
  }, [toast]);
  
  const addReport = useCallback(async (reportData: ReportFormData): Promise<string> => {
    const db = getDb();
    try {
      const newReport = {
        ...reportData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        isArchived: false,
      };
      const docRef = await addDoc(collection(db, 'reports'), newReport);
      return docRef.id;
    } catch (error) {
      console.error("Error adding report: ", error);
      toast({ title: "Error", description: "Failed to save report to the cloud.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const updateReport = useCallback(async (reportId: string, reportData: Partial<ReportFormData>) => {
    const db = getDb();
    try {
      const reportRef = doc(db, 'reports', reportId);
      await updateDoc(reportRef, {
        ...reportData,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error updating report: ", error);
      toast({ title: "Error", description: "Failed to update report in the cloud.", variant: "destructive" });
      throw error;
    }
  }, [toast]);
  
  const deleteReport = useCallback(async (reportId: string) => {
    const db = getDb();
    try {
      await deleteDoc(doc(db, 'reports', reportId));
    } catch (error) {
      console.error("Error deleting report: ", error);
      toast({ title: "Error", description: "Failed to delete report from the cloud.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const deleteReports = useCallback(async (reportIds: string[]) => {
    const db = getDb();
    try {
      const batch = writeBatch(db);
      reportIds.forEach(id => {
        const reportRef = doc(db, 'reports', id);
        batch.delete(reportRef);
      });
      await batch.commit();
    } catch (error) {
      console.error("Error deleting reports: ", error);
      toast({ title: "Error", description: "Failed to delete reports from the cloud.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const setReportArchived = useCallback(async (reportId: string, isArchived: boolean, folderId?: string | null) => {
    const db = getDb();
    try {
      const updateData: any = { isArchived, updatedAt: serverTimestamp() };
      if (folderId !== undefined) {
          updateData.folderId = folderId;
      }
      if (!isArchived) {
          updateData.folderId = null;
      }
      await updateDoc(doc(db, 'reports', reportId), updateData);
    } catch (error) {
      console.error("Error updating archive status: ", error);
      toast({ title: "Error", description: "Failed to update report archive status.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  return (
    <ReportContext.Provider value={{ reports, loading, addReport, updateReport, deleteReport, deleteReports, setReportArchived }}>
      {children}
    </ReportContext.Provider>
  );
}

export function useReports() {
  const context = useContext(ReportContext);
  if (context === undefined) {
    throw new Error('useReports must be used within a ReportProvider');
  }
  return context;
}

// Expose the context for safe consumption
useReports.__Context = ReportContext;

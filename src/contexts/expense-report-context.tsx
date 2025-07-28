
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { ExpenseReport, ExpenseReportFormValues } from '@/lib/schema';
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
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';
import { format } from 'date-fns';

interface ExpenseReportContextType {
  reports: ExpenseReport[];
  loading: boolean;
  addReport: (newReport: ExpenseReportFormValues) => Promise<void>;
  updateReport: (reportId: string, updatedReport: Partial<ExpenseReport>) => Promise<void>;
  deleteReport: (reportId: string) => Promise<void>;
  deleteReports: (reportIds: string[]) => Promise<void>;
  setReportArchived: (reportId: string, isArchived: boolean, folderId?: string | null) => Promise<void>;
  getReportById: (reportId: string) => ExpenseReport | undefined;
}

const ExpenseReportContext = createContext<ExpenseReportContextType | undefined>(undefined);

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

export function ExpenseReportProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<ExpenseReport[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    setLoading(true);
    try {
      const db = getDb();
      const reportsCollection = collection(db, 'expense-reports');
      const unsubscribe = onSnapshot(reportsCollection, (snapshot) => {
        const reportsData = snapshot.docs.map(doc => {
          const data = doc.data();
          const convertedData = convertTimestamps(data);
          return {
            id: doc.id,
            ...convertedData,
          } as ExpenseReport;
        });
        setReports(reportsData.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()));
        setLoading(false);
      }, (error) => {
        console.error("Error fetching expense reports from Firestore: ", error);
        toast({ title: "Error", description: "Could not load expense report data from the cloud.", variant: "destructive" });
        setLoading(false);
      });
      
      return () => unsubscribe();
    } catch(e) {
      setLoading(false);
    }
  }, [toast]);


  const addReport = useCallback(async (reportData: ExpenseReportFormValues) => {
    const db = getDb();
    const reportDate = reportData.transactions[0]?.date || new Date();
    const dateString = format(reportDate, 'yyyyMMdd');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const titleSlug = reportData.title.substring(0, 10).replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'REPORT';
    
    const newReport = {
      ...reportData,
      reportId: reportData.reportId || `${titleSlug}-${dateString}-${randomSuffix}`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      isArchived: false,
    };
    try {
      await addDoc(collection(db, 'expense-reports'), newReport);
    } catch (error) {
      console.error("Error adding expense report: ", error);
      toast({ title: "Error", description: "Failed to save expense report.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const updateReport = useCallback(async (reportId: string, reportData: Partial<ExpenseReport>) => {
    const db = getDb();
    try {
      const reportRef = doc(db, 'expense-reports', reportId);
      await updateDoc(reportRef, {
        ...reportData,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
        console.error("Error updating expense report: ", error);
        toast({ title: "Error", description: "Failed to update expense report.", variant: "destructive" });
        throw error;
    }
  }, [toast]);

  const deleteReport = useCallback(async (reportId: string) => {
    const db = getDb();
    try {
      await deleteDoc(doc(db, 'expense-reports', reportId));
    } catch (error) {
      console.error("Error deleting expense report: ", error);
      toast({ title: "Error", description: "Failed to delete expense report.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const deleteReports = useCallback(async (reportIds: string[]) => {
    const db = getDb();
     try {
      const batch = writeBatch(db);
      reportIds.forEach(id => {
        const reportRef = doc(db, 'expense-reports', id);
        batch.delete(reportRef);
      });
      await batch.commit();
    } catch (error) {
      console.error("Error deleting reports: ", error);
      toast({ title: "Error", description: "Failed to delete reports.", variant: "destructive" });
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
        await updateDoc(doc(db, 'expense-reports', reportId), updateData);
    } catch (error) {
        console.error("Error updating archive status: ", error);
        toast({ title: "Error", description: "Failed to update archive status.", variant: "destructive" });
        throw error;
    }
  }, [toast]);
  
  const getReportById = useCallback((reportId: string) => {
    return reports.find(r => r.id === reportId);
  }, [reports]);


  return (
    <ExpenseReportContext.Provider value={{ reports, loading, addReport, updateReport, deleteReport, deleteReports, getReportById, setReportArchived }}>
      {children}
    </ExpenseReportContext.Provider>
  );
}

export function useExpenseReports() {
  const context = useContext(ExpenseReportContext);
  if (context === undefined) {
    throw new Error('useExpenseReports must be used within a ExpenseReportProvider');
  }
  return context;
}

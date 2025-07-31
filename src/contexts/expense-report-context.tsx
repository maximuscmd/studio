
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { ExpenseReport, ExpenseReportFormValues } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc, writeBatch, serverTimestamp, Timestamp, query, where } from 'firebase/firestore';
import { useSyncStatus } from './sync-status-context';
import { useAuth } from './auth-context';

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

const safeToDate = (timestamp: any): Date | undefined => {
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate();
  }
  if (timestamp instanceof Date) {
    return timestamp;
  }
  return undefined;
};

export function ExpenseReportProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<ExpenseReport[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { setPendingWrites, decrementPendingWrites } = useSyncStatus();
  const { authenticatedTechnician, loading: authLoading } = useAuth();

  const organizationId = authenticatedTechnician?.organizationId;

  useEffect(() => {
    if (authLoading || !db || !organizationId) {
        setReports([]);
        setLoading(false);
        return;
    }
    
    setLoading(true);
    const q = query(collection(db, "expenseReports"), where("organizationId", "==", organizationId));

    const unsubscribe = onSnapshot(q,
      (querySnapshot) => {
        const reportsData = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            ...data,
            id: doc.id,
            createdAt: safeToDate(data.createdAt),
            updatedAt: safeToDate(data.updatedAt),
            transactions: data.transactions?.map((t: any) => ({ ...t, date: safeToDate(t.date) })) || [],
          } as ExpenseReport;
        });
        setReports(reportsData.sort((a,b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0)));
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching expense reports: ", error);
        toast({ title: "Error", description: "Could not load expense report data. Check permissions.", variant: "destructive" });
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [toast, authLoading, organizationId]);

  const addReport = useCallback(async (reportData: ExpenseReportFormValues) => {
    if (!db || !organizationId) throw new Error("Firestore is not initialized or user is not in an organization.");
    setPendingWrites(prev => prev + 1);
    try {
      await addDoc(collection(db, "expenseReports"), {
        ...reportData,
        organizationId,
        isArchived: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error adding expense report: ", error);
      toast({ title: "Error", description: "Could not add new expense report.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites, organizationId]);

  const updateReport = useCallback(async (reportId: string, reportData: Partial<ExpenseReport>) => {
    if (!db) throw new Error("Firestore is not initialized.");
    setPendingWrites(prev => prev + 1);
    try {
      const reportRef = doc(db, "expenseReports", reportId);
      await updateDoc(reportRef, {
        ...reportData,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error updating expense report: ", error);
      toast({ title: "Error", description: "Could not update expense report.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);

  const deleteReport = useCallback(async (reportId: string) => {
    if (!db) throw new Error("Firestore is not initialized.");
    setPendingWrites(prev => prev + 1);
    try {
      await deleteDoc(doc(db, "expenseReports", reportId));
    } catch (error) {
      console.error("Error deleting expense report: ", error);
      toast({ title: "Error", description: "Could not delete expense report.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);

  const deleteReports = useCallback(async (reportIds: string[]) => {
    if (!db) throw new Error("Firestore is not initialized.");
    setPendingWrites(prev => prev + reportIds.length);
    const batch = writeBatch(db);
    try {
      reportIds.forEach(id => {
        const docRef = doc(db, "expenseReports", id);
        batch.delete(docRef);
      });
      await batch.commit();
    } catch (error) {
      console.error("Error deleting expense reports: ", error);
      toast({ title: "Error", description: "Could not delete selected expense reports.", variant: "destructive" });
      throw error;
    } finally {
      reportIds.forEach(() => decrementPendingWrites());
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);
  
  const setReportArchived = useCallback(async (reportId: string, isArchived: boolean, folderId?: string | null) => {
    const updateData: Partial<ExpenseReport> = { isArchived, folderId: isArchived ? folderId ?? undefined : undefined };
    await updateReport(reportId, updateData);
  }, [updateReport]);
  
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


'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Report, ReportFormData } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc, writeBatch, serverTimestamp, Timestamp, query, where } from 'firebase/firestore';
import { useSyncStatus } from './sync-status-context';
import { useAuth } from './auth-context';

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

const safeToDate = (timestamp: any): Date | undefined => {
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate();
  }
  if (timestamp instanceof Date) {
    return timestamp;
  }
  return undefined;
};

export function ReportProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<Report[]>([]);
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
    const q = query(collection(db, "reports"), where("organizationId", "==", organizationId));

    const unsubscribe = onSnapshot(q,
      (querySnapshot) => {
        const reportsData = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            ...data,
            id: doc.id,
            date: safeToDate(data.date),
            createdAt: safeToDate(data.createdAt),
            updatedAt: safeToDate(data.updatedAt),
            works: data.works?.map((w: any) => ({ ...w, date: safeToDate(w.date) })) || [],
          } as Report;
        });
        setReports(reportsData.sort((a,b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0)));
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching reports: ", error);
        toast({ title: "Error", description: "Could not load report data. Check permissions.", variant: "destructive" });
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [toast, authLoading, organizationId]);

  const addReport = useCallback(async (reportData: ReportFormData): Promise<string> => {
    if (!db || !organizationId) throw new Error("Firestore is not initialized or user is not in an organization.");
    setPendingWrites(prev => prev + 1);
    try {
      const docRef = await addDoc(collection(db, "reports"), {
        ...reportData,
        organizationId,
        isArchived: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (error) {
        console.error("Error adding report: ", error);
        toast({ title: "Error", description: "Could not add new report.", variant: "destructive" });
        throw error;
    } finally {
        decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites, organizationId]);

  const updateReport = useCallback(async (reportId: string, reportData: Partial<ReportFormData>) => {
    if (!db) throw new Error("Firestore is not initialized.");
    setPendingWrites(prev => prev + 1);
    try {
      const reportRef = doc(db, "reports", reportId);
      await updateDoc(reportRef, {
        ...reportData,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error updating report: ", error);
      toast({ title: "Error", description: "Could not update report.", variant: "destructive" });
      throw error;
    } finally {
      decrementPendingWrites();
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);

  const deleteReport = useCallback(async (reportId: string) => {
    if (!db) throw new Error("Firestore is not initialized.");
    setPendingWrites(prev => prev + 1);
    try {
      await deleteDoc(doc(db, "reports", reportId));
    } catch (error) {
      console.error("Error deleting report: ", error);
      toast({ title: "Error", description: "Could not delete report.", variant: "destructive" });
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
        const docRef = doc(db, "reports", id);
        batch.delete(docRef);
      });
      await batch.commit();
    } catch (error) {
      console.error("Error deleting reports: ", error);
      toast({ title: "Error", description: "Could not delete selected reports.", variant: "destructive" });
      throw error;
    } finally {
      reportIds.forEach(() => decrementPendingWrites());
    }
  }, [toast, setPendingWrites, decrementPendingWrites]);
  
  const setReportArchived = useCallback(async (reportId: string, isArchived: boolean, folderId?: string | null) => {
    const updateData: Partial<Report> = { isArchived, folderId: isArchived ? folderId ?? undefined : undefined };
    await updateReport(reportId, updateData);
  }, [updateReport]);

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

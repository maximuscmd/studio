
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { collection, onSnapshot, query, orderBy, Timestamp, addDoc, updateDoc, deleteDoc, doc, writeBatch } from 'firebase/firestore';
import { db, storage } from '@/lib/firebase';
import { ref, deleteObject } from "firebase/storage";
import type { Report, ReportFormData } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';

interface ReportContextType {
  reports: Report[];
  loading: boolean;
  addReport: (newReport: ReportFormData) => Promise<void>;
  updateReport: (reportId: string, updatedReport: ReportFormData) => Promise<void>;
  deleteReport: (reportId: string) => Promise<void>;
  deleteReports: (reports: Report[]) => Promise<void>;
}

const ReportContext = createContext<ReportContextType | undefined>(undefined);

export function ReportProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const reportsQuery = query(collection(db, 'reports'), orderBy('date', 'desc'));
    
    const unsubscribe = onSnapshot(reportsQuery, (querySnapshot) => {
        const reportsData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            const reportDate = (data.date as Timestamp)?.toDate() || new Date();

            return {
                id: doc.id,
                ...data,
                date: reportDate,
                createdAt: (data.createdAt as Timestamp)?.toDate(),
                updatedAt: (data.updatedAt as Timestamp)?.toDate(),
                works: data.works?.map((work: any) => ({
                    ...work,
                    date: (work.date as Timestamp)?.toDate() || reportDate,
                })) || []
            } as Report;
        });
        setReports(reportsData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching reports:", error);
        toast({ title: "Error", description: "Could not fetch reports.", variant: "destructive" });
        setLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  const addReport = useCallback(async (reportData: ReportFormData) => {
    const optimisticReport: Report = {
      id: `optimistic-${Date.now()}`,
      ...reportData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setReports(prev => [optimisticReport, ...prev].sort((a, b) => b.date.getTime() - a.date.getTime()));

    try {
      await addDoc(collection(db, "reports"), {
        ...reportData,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
    } catch (error) {
      console.error("Error adding report: ", error);
      toast({ title: "Error", description: "Failed to save report.", variant: "destructive" });
      setReports(prev => prev.filter(r => r.id !== optimisticReport.id));
    }
  }, [toast]);

  const updateReport = useCallback(async (reportId: string, reportData: ReportFormData) => {
    const originalReports = reports;
    const optimisticReport = {
        ...reports.find(r => r.id === reportId),
        ...reportData,
        updatedAt: new Date(),
    } as Report;

    setReports(prev => prev.map(r => r.id === reportId ? optimisticReport : r));

    try {
      await updateDoc(doc(db, 'reports', reportId), {
        ...reportData,
        updatedAt: Timestamp.now(),
      });
    } catch (error) {
      console.error("Error updating report: ", error);
      toast({ title: "Error", description: "Failed to update report.", variant: "destructive" });
      setReports(originalReports);
    }
  }, [reports, toast]);

  const deleteReport = useCallback(async (reportId: string) => {
    const originalReports = reports;
    const reportToDelete = originalReports.find(r => r.id === reportId);
    if (!reportToDelete) return;
    
    setReports(prev => prev.filter(r => r.id !== reportId));

    try {
        for (const work of reportToDelete.works) {
            if (work.attachments) {
              for (const attachment of work.attachments) {
                if (attachment.path) {
                  await deleteObject(ref(storage, attachment.path)).catch(err => console.warn("Attachment not found, skipping.", err));
                }
              }
            }
        }
        await deleteDoc(doc(db, 'reports', reportId));
    } catch (error) {
      console.error("Error deleting report: ", error);
      toast({ title: "Error", description: "Failed to delete report.", variant: "destructive" });
      setReports(originalReports);
    }
  }, [reports, toast]);

  const deleteReports = useCallback(async (reportsToDelete: Report[]) => {
    const originalReports = reports;
    const reportIdsToDelete = reportsToDelete.map(r => r.id);
    setReports(prev => prev.filter(r => !reportIdsToDelete.includes(r.id)));

    try {
      const batch = writeBatch(db);
      for (const report of reportsToDelete) {
        for (const work of report.works) {
            if (work.attachments) {
              for (const attachment of work.attachments) {
                if (attachment.path) {
                    await deleteObject(ref(storage, attachment.path)).catch(err => console.warn("Attachment not found, skipping.", err));
                }
              }
            }
        }
        batch.delete(doc(db, 'reports', report.id));
      }
      await batch.commit();
    } catch (error) {
      console.error("Error deleting reports: ", error);
      toast({ title: "Error", description: "Failed to delete reports.", variant: "destructive" });
      setReports(originalReports);
    }
  }, [reports, toast]);

  return (
    <ReportContext.Provider value={{ reports, loading, addReport, updateReport, deleteReport, deleteReports }}>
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

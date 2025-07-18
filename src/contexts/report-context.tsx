
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { collection, onSnapshot, query, orderBy, Timestamp, addDoc, updateDoc, deleteDoc, doc, writeBatch } from 'firebase/firestore';
import { db, storage } from '@/lib/firebase';
import { ref, deleteObject } from "firebase/storage";
import type { Report, ReportFormData } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';

const CACHE_KEY = 'reportsCache';

interface ReportContextType {
  reports: Report[];
  loading: boolean;
  addReport: (newReport: ReportFormData) => Promise<void>;
  updateReport: (reportId: string, updatedReport: ReportFormData) => Promise<void>;
  deleteReport: (reportId: string) => Promise<void>;
  deleteReports: (reports: Report[]) => Promise<void>;
}

const ReportContext = createContext<ReportContextType | undefined>(undefined);

const safeParseDate = (date: any): Date => {
  if (date instanceof Timestamp) return date.toDate();
  if (typeof date === 'string' || typeof date === 'number') {
    const d = new Date(date);
    if (!isNaN(d.getTime())) return d;
  }
  if (date instanceof Date) return date;
  return new Date();
}

export function ReportProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    // 1. Load from localStorage first
    try {
        const cachedReports = localStorage.getItem(CACHE_KEY);
        if (cachedReports) {
            const parsedReports = JSON.parse(cachedReports).map((r: any) => ({
                ...r,
                date: safeParseDate(r.date),
                createdAt: r.createdAt ? safeParseDate(r.createdAt) : undefined,
                updatedAt: r.updatedAt ? safeParseDate(r.updatedAt) : undefined,
                works: r.works?.map((w: any) => ({ ...w, date: safeParseDate(w.date) })) || []
            }));
            setReports(parsedReports);
            setLoading(false); // Data is loaded from cache, no need for loading state.
        } else {
            setLoading(true); // No cache, so we are truly loading.
        }
    } catch (error) {
        console.error("Failed to load reports from localStorage", error);
        setLoading(true); // If cache fails, we need to load from Firestore.
    }
    
    // 2. Subscribe to Firebase
    const reportsQuery = query(collection(db, 'reports'), orderBy('date', 'desc'));
    
    const unsubscribe = onSnapshot(reportsQuery, (querySnapshot) => {
        const reportsData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                date: safeParseDate(data.date),
                createdAt: safeParseDate(data.createdAt),
                updatedAt: safeParseDate(data.updatedAt),
                works: data.works?.map((work: any) => ({
                    ...work,
                    date: safeParseDate(work.date),
                })) || []
            } as Report;
        });
        setReports(reportsData);
        localStorage.setItem(CACHE_KEY, JSON.stringify(reportsData));
        setLoading(false);
    }, (error) => {
        console.error("Error fetching reports:", error);
        toast({ title: "Error", description: "Could not fetch reports from cloud. Displaying cached data.", variant: "destructive" });
        setLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  const addReport = useCallback(async (reportData: ReportFormData) => {
    const optimisticId = `optimistic-${Date.now()}`;
    const optimisticReport: Report = {
      id: optimisticId,
      ...reportData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setReports(prev => {
        const newReports = [...prev, optimisticReport].sort((a, b) => safeParseDate(b.date).getTime() - safeParseDate(a.date).getTime());
        localStorage.setItem(CACHE_KEY, JSON.stringify(newReports));
        return newReports;
    });

    try {
      const docRef = await addDoc(collection(db, "reports"), {
        ...reportData,
        date: Timestamp.fromDate(safeParseDate(reportData.date)),
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        works: reportData.works.map(w => ({...w, date: Timestamp.fromDate(safeParseDate(w.date))})),
      });
      setReports(prev => {
          const finalReports = prev.map(r => r.id === optimisticId ? {...r, id: docRef.id } : r);
          localStorage.setItem(CACHE_KEY, JSON.stringify(finalReports));
          return finalReports;
      });
    } catch (error) {
      console.error("Error adding report: ", error);
      toast({ title: "Error", description: "Failed to save report. Reverting changes.", variant: "destructive" });
      setReports(prev => {
          const revertedReports = prev.filter(r => r.id !== optimisticId);
          localStorage.setItem(CACHE_KEY, JSON.stringify(revertedReports));
          return revertedReports;
      });
      throw error;
    }
  }, [toast]);

  const updateReport = useCallback(async (reportId: string, reportData: ReportFormData) => {
    const originalReports = [...reports];
    const optimisticReport = {
        ...reports.find(r => r.id === reportId),
        ...reportData,
        updatedAt: new Date(),
    } as Report;

    setReports(prev => {
        const newReports = prev.map(r => r.id === reportId ? optimisticReport : r);
        localStorage.setItem(CACHE_KEY, JSON.stringify(newReports));
        return newReports;
    });

    try {
      await updateDoc(doc(db, 'reports', reportId), {
        ...reportData,
        date: Timestamp.fromDate(safeParseDate(reportData.date)),
        updatedAt: Timestamp.now(),
        works: reportData.works.map(w => ({...w, date: Timestamp.fromDate(safeParseDate(w.date))})),
      });
    } catch (error) {
      console.error("Error updating report: ", error);
      toast({ title: "Error", description: "Failed to update report. Reverting changes.", variant: "destructive" });
      setReports(originalReports);
      localStorage.setItem(CACHE_KEY, JSON.stringify(originalReports));
      throw error;
    }
  }, [reports, toast]);

  const deleteAttachments = async (report: Report) => {
    for (const work of report.works) {
        if (work.attachments) {
          for (const attachment of work.attachments) {
            if (attachment.path) {
              await deleteObject(ref(storage, attachment.path)).catch(err => console.warn("Attachment not found, skipping.", err));
            }
          }
        }
    }
  }
  
  const deleteReport = useCallback(async (reportId: string) => {
    const originalReports = [...reports];
    const reportToDelete = originalReports.find(r => r.id === reportId);
    if (!reportToDelete) return;
    
    setReports(prev => {
        const newReports = prev.filter(r => r.id !== reportId);
        localStorage.setItem(CACHE_KEY, JSON.stringify(newReports));
        return newReports;
    });

    try {
        await deleteAttachments(reportToDelete);
        await deleteDoc(doc(db, 'reports', reportId));
    } catch (error) {
      console.error("Error deleting report: ", error);
      toast({ title: "Error", description: "Failed to delete report. Reverting changes.", variant: "destructive" });
      setReports(originalReports);
      localStorage.setItem(CACHE_KEY, JSON.stringify(originalReports));
    }
  }, [reports, toast]);

  const deleteReports = useCallback(async (reportsToDelete: Report[]) => {
    const originalReports = [...reports];
    const reportIdsToDelete = reportsToDelete.map(r => r.id);
    
    setReports(prev => {
        const newReports = prev.filter(r => !reportIdsToDelete.includes(r.id));
        localStorage.setItem(CACHE_KEY, JSON.stringify(newReports));
        return newReports;
    });

    try {
      const batch = writeBatch(db);
      for (const report of reportsToDelete) {
        await deleteAttachments(report);
        batch.delete(doc(db, 'reports', report.id));
      }
      await batch.commit();
    } catch (error) {
      console.error("Error deleting reports: ", error);
      toast({ title: "Error", description: "Failed to delete reports. Reverting changes.", variant: "destructive" });
      setReports(originalReports);
      localStorage.setItem(CACHE_KEY, JSON.stringify(originalReports));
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

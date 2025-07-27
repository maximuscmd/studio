
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Report, ReportFormData } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { get, set, del, keys, delMany } from 'idb-keyval';
import { useAuth } from './auth-context';

const REPORT_STORE_PREFIX = 'report-';
const REPORT_STORAGE_EVENT = 'report-storage-changed';

interface ReportContextType {
  reports: Report[];
  loading: boolean;
  addReport: (newReport: ReportFormData) => Promise<void>;
  updateReport: (reportId: string, updatedReport: Partial<ReportFormData>) => Promise<void>;
  deleteReport: (reportId: string) => Promise<void>;
  deleteReports: (reportIds: string[]) => Promise<void>;
  setReportArchived: (reportId: string, isArchived: boolean, folderId?: string | null) => Promise<void>;
}

const ReportContext = createContext<ReportContextType | undefined>(undefined);

const safeParseDate = (date: any): Date => {
  if (!date) return new Date();
  if (typeof date === 'string' || typeof date === 'number') {
    const d = new Date(date);
    if (!isNaN(d.getTime())) return d;
  }
  if (date instanceof Date) return date;
  return new Date();
};

const triggerStorageUpdate = () => {
  window.dispatchEvent(new Event(REPORT_STORAGE_EVENT));
};

export function ReportProvider({ children }: { children: ReactNode }) {
  const [allReports, setAllReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  
  // Note: We are now providing all reports to consumers,
  // and letting the individual pages do the filtering based on auth context.
  // This is to support features like Maintenance History that need all reports.
  // We can optimize this later if performance becomes an issue.

  const fetchReportsFromIndexedDB = useCallback(async () => {
    setLoading(true);
    try {
      const reportKeys = await keys();
      const reportDataPromises = reportKeys
        .filter(key => typeof key === 'string' && key.startsWith(REPORT_STORE_PREFIX))
        .map(key => get(key as string));
      
      const storedReports = await Promise.all(reportDataPromises);
      
      const parsedReports = storedReports.filter(Boolean).map((r: any) => ({
        ...r,
        isArchived: r.isArchived || false,
        date: safeParseDate(r.date),
        createdAt: r.createdAt ? safeParseDate(r.createdAt) : new Date(),
        updatedAt: r.updatedAt ? safeParseDate(r.updatedAt) : new Date(),
        works: r.works?.map((w: any) => ({ 
            ...w, 
            date: safeParseDate(w.date) 
        })) || [],
        approvals: r.approvals?.map((a: any) => ({
            ...a,
            signatureRequestedAt: a.signatureRequestedAt ? safeParseDate(a.signatureRequestedAt) : undefined,
        })) || [],
      }));

      const sortedReports = parsedReports.sort((a, b) => safeParseDate(b.date).getTime() - safeParseDate(a.date).getTime());
      setAllReports(sortedReports);

    } catch (error) {
      console.error("Failed to load reports from IndexedDB", error);
      toast({ title: "Error", description: "Could not load local report data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchReportsFromIndexedDB();
    
    const handleStorageChange = () => {
        fetchReportsFromIndexedDB();
    };

    window.addEventListener(REPORT_STORAGE_EVENT, handleStorageChange);
    return () => {
        window.removeEventListener(REPORT_STORAGE_EVENT, handleStorageChange);
    };
  }, [fetchReportsFromIndexedDB]);
  
  const addReport = useCallback(async (reportData: ReportFormData) => {
    const now = new Date();
    const newReport: Report = {
      id: uuidv4(),
      ...reportData,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await set(`${REPORT_STORE_PREFIX}${newReport.id}`, newReport);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Error adding report: ", error);
      toast({ title: "Error", description: "Failed to save report. Your browser storage might be full.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const updateReport = useCallback(async (reportId: string, reportData: Partial<ReportFormData>) => {
    try {
      const existingReport = await get(`${REPORT_STORE_PREFIX}${reportId}`);
      if (!existingReport) throw new Error("Report not found");

      const updatedReport = { ...existingReport, ...reportData, updatedAt: new Date() };

      await set(`${REPORT_STORE_PREFIX}${reportId}`, updatedReport);
      
      triggerStorageUpdate();

    } catch (error) {
      console.error("Error updating report: ", error);
      toast({ title: "Error", description: "Failed to update report.", variant: "destructive" });
      throw error;
    }
  }, [toast]);
  
  const deleteReport = useCallback(async (reportId: string) => {
    try {
      await del(`${REPORT_STORE_PREFIX}${reportId}`);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Error deleting report: ", error);
      toast({ title: "Error", description: "Failed to delete report.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const deleteReports = useCallback(async (reportIds: string[]) => {
    try {
      const keysToDelete = reportIds.map(id => `${REPORT_STORE_PREFIX}${id}`);
      await delMany(keysToDelete);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Error deleting reports: ", error);
      toast({ title: "Error", description: "Failed to delete reports.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const setReportArchived = useCallback(async (reportId: string, isArchived: boolean, folderId?: string | null) => {
    try {
        const existingReport: Report | undefined = await get(`${REPORT_STORE_PREFIX}${reportId}`);
        if (!existingReport) throw new Error("Report not found");

        const updatedReport: Report = { 
            ...existingReport, 
            isArchived, 
            updatedAt: new Date() 
        };
        
        if (isArchived) {
            updatedReport.folderId = folderId !== undefined ? folderId : existingReport.folderId;
        } else {
            delete updatedReport.folderId; // Remove folderId when restoring
        }

        await set(`${REPORT_STORE_PREFIX}${reportId}`, updatedReport);
        triggerStorageUpdate();
    } catch (error) {
        console.error("Error updating archive status: ", error);
        toast({ title: "Error", description: "Failed to update archive status.", variant: "destructive" });
        throw error;
    }
  }, [toast]);

  return (
    <ReportContext.Provider value={{ reports: allReports, loading, addReport, updateReport, deleteReport, deleteReports, setReportArchived }}>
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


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
  setReportArchived: (reportId: string, isArchived: boolean, folderId?: string) => Promise<void>;
}

const ReportContext = createContext<ReportContextType | undefined>(undefined);

const safeParseDate = (date: any): Date => {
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
  const [filteredReports, setFilteredReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { isAdmin, authenticatedTechnician, authenticatedClient, loading: authLoading } = useAuth();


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
        works: r.works?.map((w: any) => ({ ...w, date: safeParseDate(w.date) })) || []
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
    if (!authLoading) {
      if (isAdmin) {
        setFilteredReports(allReports);
      } else if (authenticatedTechnician) {
        setFilteredReports(allReports.filter(r => r.ownerId === authenticatedTechnician.id));
      } else if (authenticatedClient) {
        setFilteredReports(allReports.filter(r => r.clientName === authenticatedClient.client.name));
      } else {
        setFilteredReports([]); // No user, no reports
      }
    }
  }, [allReports, authLoading, isAdmin, authenticatedTechnician, authenticatedClient]);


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
    const newReport: Report = {
      id: uuidv4(),
      ...reportData,
      isArchived: false,
      createdAt: new Date(),
      updatedAt: new Date(),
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

  const setReportArchived = useCallback(async (reportId: string, isArchived: boolean, folderId?: string) => {
    try {
        const existingReport: Report | undefined = await get(`${REPORT_STORE_PREFIX}${reportId}`);
        if (!existingReport) throw new Error("Report not found");

        const updatedReport: Report = { 
            ...existingReport, 
            isArchived, 
            folderId: folderId !== undefined ? folderId : existingReport.folderId,
            updatedAt: new Date() 
        };

        await set(`${REPORT_STORE_PREFIX}${reportId}`, updatedReport);
        triggerStorageUpdate();
    } catch (error) {
        console.error("Error updating archive status: ", error);
        toast({ title: "Error", description: "Failed to update archive status.", variant: "destructive" });
        throw error;
    }
  }, [toast]);

  return (
    <ReportContext.Provider value={{ reports: filteredReports, loading, addReport, updateReport, deleteReport, deleteReports, setReportArchived }}>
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

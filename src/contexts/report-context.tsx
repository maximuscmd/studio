
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Report, ReportFormData } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { get, set, del, keys } from 'idb-keyval';

const REPORT_STORE_PREFIX = 'report-';

interface ReportContextType {
  reports: Report[];
  loading: boolean;
  addReport: (newReport: ReportFormData) => Promise<void>;
  updateReport: (reportId: string, updatedReport: ReportFormData) => Promise<void>;
  deleteReport: (reportId: string) => Promise<void>;
  deleteReports: (reports: Report[]) => Promise<void>;
  setReportArchived: (reportId: string, isArchived: boolean) => Promise<void>;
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

export function ReportProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchReportsFromIndexedDB = useCallback(async () => {
    try {
      const reportKeys = await keys();
      const reportDataPromises = reportKeys
        .filter(key => typeof key === 'string' && key.startsWith(REPORT_STORE_PREFIX))
        .map(key => get(key as string));
      
      const storedReports = await Promise.all(reportDataPromises);
      
      const parsedReports = storedReports.map((r: any) => ({
        ...r,
        isArchived: r.isArchived || false, // Default isArchived to false
        date: safeParseDate(r.date),
        createdAt: r.createdAt ? safeParseDate(r.createdAt) : undefined,
        updatedAt: r.updatedAt ? safeParseDate(r.updatedAt) : undefined,
        works: r.works?.map((w: any) => ({ ...w, date: safeParseDate(w.date) })) || []
      }));

      const sortedReports = parsedReports.sort((a, b) => safeParseDate(b.date).getTime() - safeParseDate(a.date).getTime());
      setReports(sortedReports);

    } catch (error) {
      console.error("Failed to load reports from IndexedDB", error);
      toast({ title: "Error", description: "Could not load local report data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchReportsFromIndexedDB();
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
      setReports(prevReports => 
        [...prevReports, newReport].sort((a, b) => safeParseDate(b.date).getTime() - safeParseDate(a.date).getTime())
      );
    } catch (error) {
      console.error("Error adding report: ", error);
      toast({ title: "Error", description: "Failed to save report. Your browser storage might be full.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const updateReport = useCallback(async (reportId: string, reportData: ReportFormData) => {
    try {
      const existingReport = await get(`${REPORT_STORE_PREFIX}${reportId}`);
      if (!existingReport) throw new Error("Report not found");

      const updatedReport = { ...existingReport, ...reportData, updatedAt: new Date() };

      await set(`${REPORT_STORE_PREFIX}${reportId}`, updatedReport);
      
      setReports(prevReports => 
        prevReports.map(r => r.id === reportId ? updatedReport : r)
                   .sort((a, b) => safeParseDate(b.date).getTime() - safeParseDate(a.date).getTime())
      );

    } catch (error) {
      console.error("Error updating report: ", error);
      toast({ title: "Error", description: "Failed to update report.", variant: "destructive" });
      throw error;
    }
  }, [toast]);
  
  const deleteReport = useCallback(async (reportId: string) => {
    try {
      await del(`${REPORT_STORE_PREFIX}${reportId}`);
      setReports(prevReports => prevReports.filter(r => r.id !== reportId));
    } catch (error) {
      console.error("Error deleting report: ", error);
      toast({ title: "Error", description: "Failed to delete report.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const deleteReports = useCallback(async (reportsToDelete: Report[]) => {
    try {
      const deletePromises = reportsToDelete.map(r => del(`${REPORT_STORE_PREFIX}${r.id}`));
      await Promise.all(deletePromises);
      
      const reportIdsToDelete = new Set(reportsToDelete.map(r => r.id));
      setReports(prevReports => prevReports.filter(r => !reportIdsToDelete.has(r.id)));

    } catch (error) {
      console.error("Error deleting reports: ", error);
      toast({ title: "Error", description: "Failed to delete reports.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const setReportArchived = useCallback(async (reportId: string, isArchived: boolean) => {
    try {
        const existingReport: Report | undefined = await get(`${REPORT_STORE_PREFIX}${reportId}`);
        if (!existingReport) throw new Error("Report not found");

        const updatedReport: Report = { ...existingReport, isArchived, updatedAt: new Date() };

        await set(`${REPORT_STORE_PREFIX}${reportId}`, updatedReport);
        
        setReports(prevReports => 
            prevReports.map(r => r.id === reportId ? updatedReport : r)
        );
    } catch (error) {
        console.error("Error updating archive status: ", error);
        toast({ title: "Error", description: "Failed to update archive status.", variant: "destructive" });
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

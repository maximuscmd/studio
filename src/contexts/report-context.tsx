
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Report, ReportFormData } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';

const REPORTS_STORAGE_KEY = 'solna-reports';
const STORAGE_EVENT_KEY = 'solna-storage-changed';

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

const triggerStorageUpdate = () => {
  window.dispatchEvent(new Event(STORAGE_EVENT_KEY));
};

export function ReportProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const loadReportsFromStorage = useCallback(() => {
    setLoading(true);
    try {
      const storedReports = localStorage.getItem(REPORTS_STORAGE_KEY);
      if (storedReports) {
        // Ensure dates are correctly parsed from JSON strings
        const parsedReports = JSON.parse(storedReports).map((r: any) => ({
          ...r,
          date: new Date(r.date),
          createdAt: new Date(r.createdAt),
          updatedAt: new Date(r.updatedAt),
          works: r.works?.map((w: any) => ({ ...w, date: new Date(w.date) })) || [],
        }));
        setReports(parsedReports);
      }
    } catch (error) {
      console.error("Failed to load reports from localStorage", error);
      toast({ title: "Error", description: "Could not load report data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadReportsFromStorage();

    const handleStorageChange = () => {
      loadReportsFromStorage();
    };

    window.addEventListener(STORAGE_EVENT_KEY, handleStorageChange);
    return () => {
      window.removeEventListener(STORAGE_EVENT_KEY, handleStorageChange);
    };
  }, [loadReportsFromStorage]);

  const saveReportsToStorage = useCallback((updatedReports: Report[]) => {
    try {
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(updatedReports));
      setReports(updatedReports);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Failed to save reports to localStorage", error);
      toast({ title: "Error", description: "Could not save report data.", variant: "destructive" });
    }
  }, [toast]);

  const addReport = useCallback(async (reportData: ReportFormData): Promise<string> => {
    const newReport: Report = {
      ...reportData,
      id: uuidv4(),
      createdAt: new Date(),
      updatedAt: new Date(),
      isArchived: false,
    };
    const updatedReports = [...reports, newReport].sort((a,b) => b.date.getTime() - a.date.getTime());
    saveReportsToStorage(updatedReports);
    return newReport.id;
  }, [reports, saveReportsToStorage]);

  const updateReport = useCallback(async (reportId: string, reportData: Partial<ReportFormData>) => {
    const updatedReports = reports.map(report => 
      report.id === reportId ? { ...report, ...reportData, updatedAt: new Date() } : report
    );
    saveReportsToStorage(updatedReports);
  }, [reports, saveReportsToStorage]);

  const deleteReport = useCallback(async (reportId: string) => {
    const updatedReports = reports.filter(r => r.id !== reportId);
    saveReportsToStorage(updatedReports);
  }, [reports, saveReportsToStorage]);

  const deleteReports = useCallback(async (reportIds: string[]) => {
    const updatedReports = reports.filter(r => !reportIds.includes(r.id));
    saveReportsToStorage(updatedReports);
  }, [reports, saveReportsToStorage]);
  
  const setReportArchived = useCallback(async (reportId: string, isArchived: boolean, folderId?: string | null) => {
    const updatedReports = reports.map(report => {
      if (report.id === reportId) {
        const updatedReport = { ...report, isArchived, updatedAt: new Date() };
        if (folderId !== undefined) {
          updatedReport.folderId = folderId;
        }
        if (!isArchived) {
          updatedReport.folderId = null;
        }
        return updatedReport;
      }
      return report;
    });
    saveReportsToStorage(updatedReports);
  }, [reports, saveReportsToStorage]);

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

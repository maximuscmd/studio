
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Report, ReportFormData } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';

const LOCAL_STORAGE_KEY = 'reports';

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

  useEffect(() => {
    try {
      const storedReports = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (storedReports) {
        const parsedReports = JSON.parse(storedReports).map((r: any) => ({
          ...r,
          date: safeParseDate(r.date),
          createdAt: r.createdAt ? safeParseDate(r.createdAt) : undefined,
          updatedAt: r.updatedAt ? safeParseDate(r.updatedAt) : undefined,
          works: r.works?.map((w: any) => ({ ...w, date: safeParseDate(w.date) })) || []
        }));
        setReports(parsedReports);
      }
    } catch (error) {
      console.error("Failed to load reports from localStorage", error);
      toast({ title: "Error", description: "Could not load local data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);
  
  const persistReports = (updatedReports: Report[]) => {
    const sortedReports = updatedReports.sort((a, b) => safeParseDate(b.date).getTime() - safeParseDate(a.date).getTime());
    setReports(sortedReports);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sortedReports));
  };
  
  const addReport = useCallback(async (reportData: ReportFormData) => {
    try {
      const newReport: Report = {
        id: uuidv4(),
        ...reportData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const updatedReports = [...reports, newReport];
      persistReports(updatedReports);
    } catch (error) {
      console.error("Error adding report: ", error);
      toast({ title: "Error", description: "Failed to save report.", variant: "destructive" });
      throw error;
    }
  }, [reports, toast]);

  const updateReport = useCallback(async (reportId: string, reportData: ReportFormData) => {
    try {
      const updatedReports = reports.map(r => 
        r.id === reportId 
          ? { ...r, ...reportData, updatedAt: new Date() } 
          : r
      );
      persistReports(updatedReports);
    } catch (error) {
      console.error("Error updating report: ", error);
      toast({ title: "Error", description: "Failed to update report.", variant: "destructive" });
      throw error;
    }
  }, [reports, toast]);
  
  const deleteReport = useCallback(async (reportId: string) => {
    try {
      const updatedReports = reports.filter(r => r.id !== reportId);
      persistReports(updatedReports);
    } catch (error) {
      console.error("Error deleting report: ", error);
      toast({ title: "Error", description: "Failed to delete report.", variant: "destructive" });
      throw error;
    }
  }, [reports, toast]);

  const deleteReports = useCallback(async (reportsToDelete: Report[]) => {
    try {
      const reportIdsToDelete = reportsToDelete.map(r => r.id);
      const updatedReports = reports.filter(r => !reportIdsToDelete.includes(r.id));
      persistReports(updatedReports);
    } catch (error) {
      console.error("Error deleting reports: ", error);
      toast({ title: "Error", description: "Failed to delete reports.", variant: "destructive" });
      throw error;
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

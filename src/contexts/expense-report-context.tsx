
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { ExpenseReport, ExpenseReportFormValues } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { format } from 'date-fns';

const EXPENSE_REPORTS_STORAGE_KEY = 'solna-expense-reports';
const STORAGE_EVENT_KEY = 'solna-storage-changed';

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

const triggerStorageUpdate = () => {
  window.dispatchEvent(new Event(STORAGE_EVENT_KEY));
};

export function ExpenseReportProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<ExpenseReport[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  
  const loadReportsFromStorage = useCallback(() => {
    setLoading(true);
    try {
      const storedReports = localStorage.getItem(EXPENSE_REPORTS_STORAGE_KEY);
      if (storedReports) {
        const parsedReports = JSON.parse(storedReports).map((r: any) => ({
          ...r,
          createdAt: new Date(r.createdAt),
          updatedAt: new Date(r.updatedAt),
          transactions: r.transactions?.map((t: any) => ({ ...t, date: new Date(t.date) })) || [],
        }));
        setReports(parsedReports);
      }
    } catch (error) {
      console.error("Failed to load expense reports from localStorage", error);
      toast({ title: "Error", description: "Could not load expense report data.", variant: "destructive" });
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

  const saveReportsToStorage = useCallback((updatedReports: ExpenseReport[]) => {
    try {
      localStorage.setItem(EXPENSE_REPORTS_STORAGE_KEY, JSON.stringify(updatedReports));
      setReports(updatedReports);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Failed to save expense reports to localStorage", error);
      toast({ title: "Error", description: "Could not save expense report data.", variant: "destructive" });
    }
  }, [toast]);

  const addReport = useCallback(async (reportData: ExpenseReportFormValues) => {
    const reportDate = reportData.transactions[0]?.date || new Date();
    const dateString = format(reportDate, 'yyyyMMdd');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const titleSlug = reportData.title.substring(0, 10).replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'REPORT';
    
    const newReport: ExpenseReport = {
      ...reportData,
      id: uuidv4(),
      reportId: reportData.reportId || `${titleSlug}-${dateString}-${randomSuffix}`,
      createdAt: new Date(),
      updatedAt: new Date(),
      isArchived: false,
    };
    const updatedReports = [...reports, newReport].sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime());
    saveReportsToStorage(updatedReports);
  }, [reports, saveReportsToStorage]);

  const updateReport = useCallback(async (reportId: string, reportData: Partial<ExpenseReport>) => {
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

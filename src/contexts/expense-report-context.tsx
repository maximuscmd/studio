
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { ExpenseReport, ExpenseReportFormValues } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { get, set, del, keys, delMany } from 'idb-keyval';
import { format } from 'date-fns';

const EXPENSE_REPORT_STORE_PREFIX = 'expense-report-';
const EXPENSE_STORAGE_EVENT = 'expense-storage-changed';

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

const safeParseDate = (date: any): Date => {
  if (typeof date === 'string' || typeof date === 'number') {
    const d = new Date(date);
    if (!isNaN(d.getTime())) return d;
  }
  if (date instanceof Date) return date;
  return new Date();
};

const triggerStorageUpdate = () => {
    window.dispatchEvent(new Event(EXPENSE_STORAGE_EVENT));
};

export function ExpenseReportProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<ExpenseReport[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchReportsFromIndexedDB = useCallback(async () => {
    setLoading(true);
    try {
      const allKeys = await keys();
      const expenseReportKeys = allKeys.filter(key => typeof key === 'string' && key.startsWith(EXPENSE_REPORT_STORE_PREFIX));

      const reportDataPromises = expenseReportKeys.map(key => get(key as string));
      const storedReports = await Promise.all(reportDataPromises);

      const parsedReports = storedReports.filter(Boolean).map((r: any) => ({
        ...r,
        isArchived: r.isArchived || false,
        createdAt: r.createdAt ? safeParseDate(r.createdAt) : new Date(),
        updatedAt: r.updatedAt ? safeParseDate(r.updatedAt) : new Date(),
        transactions: r.transactions?.map((t: any) => ({...t, date: safeParseDate(t.date)})) || [],
      }));
      
      const sortedReports = parsedReports.sort((a, b) => safeParseDate(b.createdAt).getTime() - safeParseDate(a.createdAt).getTime());
      setReports(sortedReports);

    } catch (error) {
      console.error("Failed to load expense reports from IndexedDB", error);
      toast({ title: "Error", description: "Could not process local expense report data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);
  
  useEffect(() => {
    fetchReportsFromIndexedDB();
    
    const handleStorageChange = () => {
        fetchReportsFromIndexedDB();
    };

    window.addEventListener(EXPENSE_STORAGE_EVENT, handleStorageChange);
    return () => {
        window.removeEventListener(EXPENSE_STORAGE_EVENT, handleStorageChange);
    };
  }, [fetchReportsFromIndexedDB]);


  const addReport = useCallback(async (reportData: ExpenseReportFormValues) => {
    const reportDate = reportData.transactions[0]?.date || new Date();
    const dateString = format(reportDate, 'yyyyMMdd');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const titleSlug = reportData.title.substring(0, 10).replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'REPORT';
    
    const newReport: ExpenseReport = {
      id: uuidv4(),
      reportId: reportData.reportId || `${titleSlug}-${dateString}-${randomSuffix}`,
      ...reportData,
      createdAt: new Date(),
      updatedAt: new Date(),
      isArchived: false,
    };
    try {
      await set(`${EXPENSE_REPORT_STORE_PREFIX}${newReport.id}`, newReport);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Error adding expense report: ", error);
      toast({ title: "Error", description: "Failed to save expense report.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const updateReport = useCallback(async (reportId: string, reportData: Partial<ExpenseReport>) => {
    try {
        const existingReport: ExpenseReport | undefined = await get(`${EXPENSE_REPORT_STORE_PREFIX}${reportId}`);
        if (!existingReport) {
            throw new Error('Report not found');
        }
        
        const updatedReport: ExpenseReport = {
            ...existingReport,
            ...reportData,
            updatedAt: new Date(),
        };

        await set(`${EXPENSE_REPORT_STORE_PREFIX}${reportId}`, updatedReport);
        triggerStorageUpdate();
    } catch (error) {
        console.error("Error updating expense report: ", error);
        toast({ title: "Error", description: "Failed to update expense report.", variant: "destructive" });
        throw error;
    }
  }, [toast]);

  const deleteReport = useCallback(async (reportId: string) => {
    try {
      await del(`${EXPENSE_REPORT_STORE_PREFIX}${reportId}`);
      triggerStorageUpdate();
    } catch (error) {
      console.error("Error deleting expense report: ", error);
      toast({ title: "Error", description: "Failed to delete expense report.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const deleteReports = useCallback(async (reportIds: string[]) => {
     try {
      const keysToDelete = reportIds.map(id => `${EXPENSE_REPORT_STORE_PREFIX}${id}`);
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
        const existingReport: ExpenseReport | undefined = await get(`${EXPENSE_REPORT_STORE_PREFIX}${reportId}`);
        if (!existingReport) throw new Error("Report not found");

        const updatedReport: ExpenseReport = { 
            ...existingReport, 
            isArchived, 
            updatedAt: new Date()
        };
        
        if (isArchived) {
            updatedReport.folderId = folderId !== undefined ? folderId : existingReport.folderId;
        } else {
            delete updatedReport.folderId;
        }

        await set(`${EXPENSE_REPORT_STORE_PREFIX}${reportId}`, updatedReport);
        triggerStorageUpdate();
    } catch (error) {
        console.error("Error updating archive status: ", error);
        toast({ title: "Error", description: "Failed to update archive status.", variant: "destructive" });
        throw error;
    }
  }, [toast]);
  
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

// Expose the context for safe consumption
useExpenseReports.__Context = ExpenseReportContext;

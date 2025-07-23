
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { ExpenseReport, ExpenseReportFormValues, SavedPdf } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { get, set, del, keys, delMany } from 'idb-keyval';
import { format } from 'date-fns';

const EXPENSE_REPORT_STORE_PREFIX = 'expense-report-';

interface ExpenseReportContextType {
  reports: ExpenseReport[];
  loading: boolean;
  addReport: (newReport: ExpenseReportFormValues) => Promise<void>;
  updateReport: (reportId: string, updatedReport: Partial<ExpenseReport>) => Promise<void>;
  deleteReport: (reportId: string) => Promise<void>;
  deleteReports: (reportIds: string[]) => Promise<void>;
  setReportArchived: (reportId: string, isArchived: boolean) => Promise<void>;
  getReportById: (reportId: string) => ExpenseReport | undefined;
  addPdfToReport: (reportId: string, pdfData: Omit<SavedPdf, 'id' | 'createdAt'>) => Promise<void>;
  deletePdfFromReport: (reportId: string, pdfId: string) => Promise<void>;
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


export function ExpenseReportProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<ExpenseReport[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchReportsFromIndexedDB = useCallback(async () => {
    setLoading(true);
    try {
      const reportKeys = await keys();
      const expenseReportKeys = reportKeys.filter(key => typeof key === 'string' && key.startsWith(EXPENSE_REPORT_STORE_PREFIX));

      const reportDataPromises = expenseReportKeys.map(key => get(key as string));
      const storedReports = await Promise.all(reportDataPromises);

      const parsedReports = storedReports.map((r: any) => ({
        ...r,
        isArchived: r.isArchived || false,
        createdAt: r.createdAt ? safeParseDate(r.createdAt) : new Date(),
        updatedAt: r.updatedAt ? safeParseDate(r.updatedAt) : new Date(),
        transactions: r.transactions?.map((t: any) => ({...t, date: safeParseDate(t.date)})) || [],
        savedPdfs: r.savedPdfs?.map((p: any) => ({...p, createdAt: safeParseDate(p.createdAt)})) || [],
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
      savedPdfs: [],
      isArchived: false,
    };
    try {
      await set(`${EXPENSE_REPORT_STORE_PREFIX}${newReport.id}`, newReport);
      await fetchReportsFromIndexedDB();
    } catch (error) {
      console.error("Error adding expense report: ", error);
      toast({ title: "Error", description: "Failed to save expense report.", variant: "destructive" });
      throw error;
    }
  }, [toast, fetchReportsFromIndexedDB]);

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
        await fetchReportsFromIndexedDB();
    } catch (error) {
        console.error("Error updating expense report: ", error);
        toast({ title: "Error", description: "Failed to update expense report.", variant: "destructive" });
        throw error;
    }
  }, [toast, fetchReportsFromIndexedDB]);

  const deleteReport = useCallback(async (reportId: string) => {
    try {
      await del(`${EXPENSE_REPORT_STORE_PREFIX}${reportId}`);
      await fetchReportsFromIndexedDB();
    } catch (error) {
      console.error("Error deleting expense report: ", error);
      toast({ title: "Error", description: "Failed to delete expense report.", variant: "destructive" });
      throw error;
    }
  }, [toast, fetchReportsFromIndexedDB]);

  const deleteReports = useCallback(async (reportIds: string[]) => {
     try {
      const keysToDelete = reportIds.map(id => `${EXPENSE_REPORT_STORE_PREFIX}${id}`);
      await delMany(keysToDelete);
      await fetchReportsFromIndexedDB();
    } catch (error) {
      console.error("Error deleting reports: ", error);
      toast({ title: "Error", description: "Failed to delete reports.", variant: "destructive" });
      throw error;
    }
  }, [toast, fetchReportsFromIndexedDB]);

  const setReportArchived = useCallback(async (reportId: string, isArchived: boolean) => {
    try {
        const existingReport: ExpenseReport | undefined = await get(`${EXPENSE_REPORT_STORE_PREFIX}${reportId}`);
        if (!existingReport) throw new Error("Report not found");

        const updatedReport: ExpenseReport = { ...existingReport, isArchived, updatedAt: new Date() };

        await set(`${EXPENSE_REPORT_STORE_PREFIX}${reportId}`, updatedReport);
        await fetchReportsFromIndexedDB();
    } catch (error) {
        console.error("Error updating archive status: ", error);
        toast({ title: "Error", description: "Failed to update archive status.", variant: "destructive" });
        throw error;
    }
  }, [toast, fetchReportsFromIndexedDB]);
  
  const getReportById = useCallback((reportId: string) => {
    return reports.find(r => r.id === reportId);
  }, [reports]);

  const addPdfToReport = useCallback(async (reportId: string, pdfData: Omit<SavedPdf, 'id' | 'createdAt'>) => {
    try {
        const report = await get(`${EXPENSE_REPORT_STORE_PREFIX}${reportId}`);
        if (!report) throw new Error('Report not found');
        
        const newPdf: SavedPdf = {
            ...pdfData,
            id: uuidv4(),
            createdAt: new Date(),
        };

        const updatedPdfs = [...(report.savedPdfs || []), newPdf];
        const updatedReport = { ...report, savedPdfs: updatedPdfs, updatedAt: new Date() };

        await set(`${EXPENSE_REPORT_STORE_PREFIX}${reportId}`, updatedReport);
        await fetchReportsFromIndexedDB();

    } catch (error) {
        console.error("Error adding PDF to report: ", error);
        toast({ title: "Error", description: "Failed to save PDF to the report.", variant: "destructive" });
        throw error;
    }
  }, [fetchReportsFromIndexedDB, toast]);

  const deletePdfFromReport = useCallback(async (reportId: string, pdfId: string) => {
     try {
        const report = await get(`${EXPENSE_REPORT_STORE_PREFIX}${reportId}`);
        if (!report) throw new Error('Report not found');

        const updatedPdfs = (report.savedPdfs || []).filter((pdf: SavedPdf) => pdf.id !== pdfId);
        const updatedReport = { ...report, savedPdfs: updatedPdfs, updatedAt: new Date() };

        await set(`${EXPENSE_REPORT_STORE_PREFIX}${reportId}`, updatedReport);
        await fetchReportsFromIndexedDB();
     } catch (error) {
        console.error("Error deleting PDF from report: ", error);
        toast({ title: "Error", description: "Failed to delete PDF from the report.", variant: "destructive" });
        throw error;
     }
  }, [fetchReportsFromIndexedDB, toast]);


  return (
    <ExpenseReportContext.Provider value={{ reports, loading, addReport, updateReport, deleteReport, deleteReports, getReportById, addPdfToReport, deletePdfFromReport, setReportArchived }}>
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


'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { ExpenseReport, ExpenseReportFormValues } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { get, set, del, keys, delMany } from 'idb-keyval';
import { format } from 'date-fns';

const EXPENSE_REPORT_STORE_PREFIX = 'expense-report-';

interface ExpenseReportContextType {
  reports: ExpenseReport[];
  loading: boolean;
  addReport: (newReport: ExpenseReportFormValues) => Promise<void>;
  updateReport: (reportId: string, updatedReport: ExpenseReportFormValues) => Promise<void>;
  deleteReport: (reportId: string) => Promise<void>;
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


export function ExpenseReportProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<ExpenseReport[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchReportsFromIndexedDB = useCallback(async () => {
    setLoading(true);
    try {
      const reportKeys = await keys();
      const expenseReportKeys = reportKeys.filter(key => typeof key === 'string' && key.startsWith(EXPENSE_REPORT_STORE_PREFIX));

      if (expenseReportKeys.length > 0) {
        await delMany(expenseReportKeys);
        toast({ title: 'Data Cleared', description: 'All expense reports have been cleared.' });
      }

      setReports([]); // Immediately clear the state

    } catch (error) {
      console.error("Failed to load or clear expense reports from IndexedDB", error);
      toast({ title: "Error", description: "Could not process local expense report data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchReportsFromIndexedDB();
  }, [fetchReportsFromIndexedDB]);

  const addReport = useCallback(async (reportData: ExpenseReportFormValues) => {
    // The date for the report ID is taken from the first transaction
    const reportDate = reportData.transactions[0]?.date || new Date();
    const dateString = format(reportDate, 'yyyyMMdd');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    // The title for the report ID is taken from the main report title
    const titleSlug = reportData.title.substring(0, 10).replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'REPORT';
    
    const newReport: ExpenseReport = {
      id: uuidv4(),
      reportId: reportData.reportId || `${titleSlug}-${dateString}-${randomSuffix}`,
      title: reportData.title,
      clientId: reportData.clientId,
      engineerId: reportData.engineerId,
      engineerSignature: reportData.engineerSignature,
      transactions: reportData.transactions,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    try {
      await set(`${EXPENSE_REPORT_STORE_PREFIX}${newReport.id}`, newReport);
      // After adding, we should refetch to show the new data, not clear it.
      // So we need a different fetch function for normal operations.
      // For now, let's just update state manually.
       const currentKeys = await keys();
      const reportDataPromises = currentKeys
        .filter(key => typeof key === 'string' && key.startsWith(EXPENSE_REPORT_STORE_PREFIX))
        .map(key => get(key as string));
      const storedReports = await Promise.all(reportDataPromises);
      const parsedReports = storedReports.map((r: any) => ({
        ...r,
        createdAt: r.createdAt ? safeParseDate(r.createdAt) : new Date(),
        updatedAt: r.updatedAt ? safeParseDate(r.updatedAt) : new Date(),
        transactions: r.transactions?.map((t: any) => ({...t, date: safeParseDate(t.date)})) || []
      }));
      const sortedReports = parsedReports.sort((a, b) => safeParseDate(b.createdAt).getTime() - safeParseDate(a.createdAt).getTime());
      setReports(sortedReports);

    } catch (error) {
      console.error("Error adding expense report: ", error);
      toast({ title: "Error", description: "Failed to save expense report.", variant: "destructive" });
      throw error;
    }
  }, [toast]);

  const updateReport = useCallback(async (reportId: string, reportData: ExpenseReportFormValues) => {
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
        const currentKeys = await keys();
        const reportDataPromises = currentKeys
          .filter(key => typeof key === 'string' && key.startsWith(EXPENSE_REPORT_STORE_PREFIX))
          .map(key => get(key as string));
        const storedReports = await Promise.all(reportDataPromises);
         const parsedReports = storedReports.map((r: any) => ({
            ...r,
            createdAt: r.createdAt ? safeParseDate(r.createdAt) : new Date(),
            updatedAt: r.updatedAt ? safeParseDate(r.updatedAt) : new Date(),
            transactions: r.transactions?.map((t: any) => ({...t, date: safeParseDate(t.date)})) || []
        }));
        const sortedReports = parsedReports.sort((a, b) => safeParseDate(b.createdAt).getTime() - safeParseDate(a.createdAt).getTime());
        setReports(sortedReports);
    } catch (error) {
        console.error("Error updating expense report: ", error);
        toast({ title: "Error", description: "Failed to update expense report.", variant: "destructive" });
        throw error;
    }
  }, [toast]);

  const deleteReport = useCallback(async (reportId: string) => {
    try {
      await del(`${EXPENSE_REPORT_STORE_PREFIX}${reportId}`);
      const currentKeys = await keys();
      const reportDataPromises = currentKeys
        .filter(key => typeof key === 'string' && key.startsWith(EXPENSE_REPORT_STORE_PREFIX))
        .map(key => get(key as string));
      const storedReports = await Promise.all(reportDataPromises);
       const parsedReports = storedReports.map((r: any) => ({
            ...r,
            createdAt: r.createdAt ? safeParseDate(r.createdAt) : new Date(),
            updatedAt: r.updatedAt ? safeParseDate(r.updatedAt) : new Date(),
            transactions: r.transactions?.map((t: any) => ({...t, date: safeParseDate(t.date)})) || []
        }));
      const sortedReports = parsedReports.sort((a, b) => safeParseDate(b.createdAt).getTime() - safeParseDate(a.createdAt).getTime());
      setReports(sortedReports);
    } catch (error) {
      console.error("Error deleting expense report: ", error);
      toast({ title: "Error", description: "Failed to delete expense report.", variant: "destructive" });
      throw error;
    }
  }, [toast]);
  
  const getReportById = useCallback((reportId: string) => {
    return reports.find(r => r.id === reportId);
  }, [reports]);

  return (
    <ExpenseReportContext.Provider value={{ reports, loading, addReport, updateReport, deleteReport, getReportById }}>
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

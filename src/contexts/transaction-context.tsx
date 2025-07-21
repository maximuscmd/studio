
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Transaction, TransactionFormData } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { get, set, del, keys, delMany } from 'idb-keyval';

const TRANSACTION_STORE_PREFIX = 'transaction-';

interface TransactionContextType {
  transactions: Transaction[];
  loading: boolean;
  addTransaction: (newTransaction: TransactionFormData) => Promise<void>;
  updateTransaction: (transactionId: string, updatedTransaction: TransactionFormData) => Promise<void>;
  deleteTransaction: (transactionId: string) => Promise<void>;
  deleteTransactions: (transactionIds: string[]) => Promise<void>;
}

const TransactionContext = createContext<TransactionContextType | undefined>(undefined);

const safeParseDate = (date: any): Date => {
  if (typeof date === 'string' || typeof date === 'number') {
    const d = new Date(date);
    if (!isNaN(d.getTime())) return d;
  }
  if (date instanceof Date) return date;
  return new Date();
};


export function TransactionProvider({ children }: { children: ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchTransactionsFromIndexedDB = useCallback(async () => {
    setLoading(true);
    try {
      const transactionKeys = await keys();
      const transactionDataPromises = transactionKeys
        .filter(key => typeof key === 'string' && key.startsWith(TRANSACTION_STORE_PREFIX))
        .map(key => get(key as string));
      
      const storedTransactions = await Promise.all(transactionDataPromises);
      
      const parsedTransactions = storedTransactions.map((t: any) => ({
        ...t,
        date: safeParseDate(t.date),
        createdAt: t.createdAt ? safeParseDate(t.createdAt) : new Date(),
        updatedAt: t.updatedAt ? safeParseDate(t.updatedAt) : new Date(),
      }));

      const sortedTransactions = parsedTransactions.sort((a, b) => safeParseDate(b.date).getTime() - safeParseDate(a.date).getTime());
      setTransactions(sortedTransactions);

    } catch (error) {
      console.error("Failed to load transactions from IndexedDB", error);
      toast({ title: "Error", description: "Could not load local transaction data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchTransactionsFromIndexedDB();
  }, [fetchTransactionsFromIndexedDB]);

  const addTransaction = useCallback(async (transactionData: TransactionFormData) => {
    const newTransaction: Transaction = {
      id: uuidv4(),
      ...transactionData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    try {
      await set(`${TRANSACTION_STORE_PREFIX}${newTransaction.id}`, newTransaction);
      await fetchTransactionsFromIndexedDB();
    } catch (error) {
      console.error("Error adding transaction: ", error);
      toast({ title: "Error", description: "Failed to save transaction.", variant: "destructive" });
      throw error;
    }
  }, [toast, fetchTransactionsFromIndexedDB]);

  const updateTransaction = useCallback(async (transactionId: string, transactionData: TransactionFormData) => {
    try {
      const existingTransaction = await get(`${TRANSACTION_STORE_PREFIX}${transactionId}`);
      if (!existingTransaction) throw new Error("Transaction not found");

      const updatedTransaction = { ...existingTransaction, ...transactionData, updatedAt: new Date() };

      await set(`${TRANSACTION_STORE_PREFIX}${transactionId}`, updatedTransaction);
      
      await fetchTransactionsFromIndexedDB();

    } catch (error) {
      console.error("Error updating transaction: ", error);
      toast({ title: "Error", description: "Failed to update transaction.", variant: "destructive" });
      throw error;
    }
  }, [toast, fetchTransactionsFromIndexedDB]);

  const deleteTransaction = useCallback(async (transactionId: string) => {
    try {
      await del(`${TRANSACTION_STORE_PREFIX}${transactionId}`);
      await fetchTransactionsFromIndexedDB();
    } catch (error) {
      console.error("Error deleting transaction: ", error);
      toast({ title: "Error", description: "Failed to delete transaction.", variant: "destructive" });
      throw error;
    }
  }, [toast, fetchTransactionsFromIndexedDB]);
  
  const deleteTransactions = useCallback(async (transactionIds: string[]) => {
    try {
      const keysToDelete = transactionIds.map(id => `${TRANSACTION_STORE_PREFIX}${id}`);
      await delMany(keysToDelete);
      await fetchTransactionsFromIndexedDB();
    } catch (error) {
      console.error("Error deleting transactions: ", error);
      toast({ title: "Error", description: "Failed to delete transactions.", variant: "destructive" });
      throw error;
    }
  }, [toast, fetchTransactionsFromIndexedDB]);


  return (
    <TransactionContext.Provider value={{ transactions, loading, addTransaction, updateTransaction, deleteTransaction, deleteTransactions }}>
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransactions() {
  const context = useContext(TransactionContext);
  if (context === undefined) {
    throw new Error('useTransactions must be used within a TransactionProvider');
  }
  return context;
}

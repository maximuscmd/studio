
'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { onSnapshot, collection, getFirestore } from 'firebase/firestore';
import { db } from '@/lib/firebase';

type SyncStatus = 'synced' | 'pending' | 'offline';

interface SyncStatusContextType {
  status: SyncStatus;
  pendingWrites: number;
  setPendingWrites: React.Dispatch<React.SetStateAction<number>>;
  decrementPendingWrites: () => void;
}

const SyncStatusContext = createContext<SyncStatusContextType | undefined>(undefined);

export function SyncStatusProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SyncStatus>('pending');
  const [pendingWrites, setPendingWrites] = useState(0);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'onLine' in navigator) {
        setStatus(navigator.onLine ? 'pending' : 'offline');

        const handleOnline = () => setStatus(db ? 'pending' : 'offline');
        const handleOffline = () => setStatus('offline');

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        
        // If db is not initialized, don't attempt to connect.
        if (!db) {
            setStatus('offline');
            return;
        }
        
        // This snapshot listener acts as a heartbeat to confirm connection to Firestore.
        // We listen to a non-existent collection to minimize data transfer.
        const unsubscribe = onSnapshot(collection(db, "__heartbeat__"), {
            next: () => setStatus(p => (p === 'offline' ? p : 'pending')),
            error: () => setStatus('offline'),
        });
        
        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
            unsubscribe();
        };
    }
  }, []);

  useEffect(() => {
    if (status !== 'offline' && pendingWrites === 0) {
        // Use a timeout to avoid rapidly flashing between pending and synced
        const timer = setTimeout(() => setStatus('synced'), 500);
        return () => clearTimeout(timer);
    }
     if (status !== 'offline' && pendingWrites > 0) {
        setStatus('pending');
    }
  }, [pendingWrites, status]);

  const decrementPendingWrites = useCallback(() => {
    setPendingWrites(prev => Math.max(0, prev - 1));
  }, []);

  const value = { status, pendingWrites, setPendingWrites, decrementPendingWrites };

  return (
    <SyncStatusContext.Provider value={value}>
      {children}
    </SyncStatusContext.Provider>
  );
}

export function useSyncStatus() {
  const context = useContext(SyncStatusContext);
  if (context === undefined) {
    throw new Error('useSyncStatus must be used within a SyncStatusProvider');
  }
  return context;
}

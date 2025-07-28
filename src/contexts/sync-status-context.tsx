
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { db } from '@/lib/firebase';
import { onSnapshot, doc, getFirestore } from 'firebase/firestore';

type SyncStatus = 'synced' | 'pending' | 'offline' | 'unknown';

interface SyncStatusContextType {
  status: SyncStatus;
  pendingWrites: number;
}

const SyncStatusContext = createContext<SyncStatusContextType | undefined>(undefined);

export function SyncStatusProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SyncStatus>('unknown');
  const [pendingWrites, setPendingWrites] = useState(0);

  useEffect(() => {
    // This is a dummy document reference to listen to metadata changes.
    // Firestore SDK provides hasPendingWrites on any snapshot metadata.
    const firestore = getFirestore();
    const dummyDocRef = doc(firestore, 'status', 'dummy');

    const unsubscribe = onSnapshot(dummyDocRef, { includeMetadataChanges: true }, (doc) => {
      const hasPending = doc.metadata.hasPendingWrites;
      const isFromCache = doc.metadata.fromCache;
      
      setPendingWrites(prev => hasPending ? (prev > 0 ? prev : 1) : 0);

      if (hasPending) {
        setStatus('pending');
      } else if (!navigator.onLine) {
        setStatus('offline');
      } else if (isFromCache && navigator.onLine) {
        // Still loading data from cache, but online. Could be considered 'pending' or a transient state.
        setStatus('pending');
      } else {
        setStatus('synced');
      }
    });

    const handleOnline = () => {
        // When browser comes online, status will be updated by Firestore's onSnapshot.
        // We can force a 'pending' state to show it's trying to reconnect.
        setStatus('pending');
    };
    
    const handleOffline = () => {
        setStatus('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Set initial status
    if (!navigator.onLine) {
      handleOffline();
    }

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const value = { status, pendingWrites };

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

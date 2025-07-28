
'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getDb } from '@/lib/firebase';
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
    let unsubscribe: () => void = () => {};

    try {
      const db = getDb();
      // This is a dummy document reference to listen to metadata changes.
      // Firestore SDK provides hasPendingWrites on any snapshot metadata.
      const dummyDocRef = doc(db, 'status', 'dummy');

      unsubscribe = onSnapshot(dummyDocRef, { includeMetadataChanges: true }, (doc) => {
        const hasPending = doc.metadata.hasPendingWrites;
        const fromCache = doc.metadata.fromCache;

        // The exact number of pending writes isn't easily available, so we represent it as 1 or more.
        setPendingWrites(hasPending ? 1 : 0);
        
        if (!navigator.onLine) {
            setStatus('offline');
        } else if (hasPending) {
            setStatus('pending');
        } else if (!fromCache) {
            setStatus('synced');
        } else {
            // This state can occur when coming online but before the connection is fully established.
            // We can treat it as 'pending' to avoid a confusing UI flash.
            setStatus('pending');
        }

      }, (err) => {
          console.error("Firestore snapshot error:", err);
          setStatus('offline');
      });
    } catch (error) {
      // This might happen if firebase isn't initialized yet.
      // The component will re-render and this effect will re-run once it is.
      console.warn("Could not set up sync status listener, Firebase not ready.");
      setStatus('unknown');
    }

    const handleOnline = () => setStatus('pending'); // Assume pending sync when coming online
    const handleOffline = () => setStatus('offline');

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

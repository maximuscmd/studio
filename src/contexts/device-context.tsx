
'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { collection, onSnapshot, query, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Device } from '@/lib/schema';

interface DeviceContextType {
  devices: Device[];
  loading: boolean;
}

const DeviceContext = createContext<DeviceContextType | undefined>(undefined);

export function DeviceProvider({ children }: { children: ReactNode }) {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const devicesQuery = query(collection(db, 'devices'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(devicesQuery, (querySnapshot) => {
        const devicesData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            // Safely convert timestamps, providing fallbacks for robustness
            const safeGetDate = (timestamp: any): Date | undefined => {
              if (timestamp instanceof Timestamp) {
                return timestamp.toDate();
              }
              return undefined;
            };
            return {
                id: doc.id,
                ...data,
                createdAt: safeGetDate(data.createdAt),
                updatedAt: safeGetDate(data.updatedAt),
            } as Device;
        });
        setDevices(devicesData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching devices:", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <DeviceContext.Provider value={{ devices, loading }}>
      {children}
    </DeviceContext.Provider>
  );
}

export function useDevices() {
  const context = useContext(DeviceContext);
  if (context === undefined) {
    throw new Error('useDevices must be used within a DeviceProvider');
  }
  return context;
}


'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { collection, onSnapshot, query, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Report } from '@/lib/schema';

interface ReportContextType {
  reports: Report[];
  loading: boolean;
}

const ReportContext = createContext<ReportContextType | undefined>(undefined);

export function ReportProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const reportsQuery = query(collection(db, 'reports'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(reportsQuery, (querySnapshot) => {
        const reportsData = querySnapshot.docs.map(doc => {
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
                date: safeGetDate(data.date) || new Date(), // fallback to now
                createdAt: safeGetDate(data.createdAt),
                updatedAt: safeGetDate(data.updatedAt),
                works: data.works?.map((work: any) => ({
                    ...work,
                    date: safeGetDate(work.date) || safeGetDate(data.date) || new Date(),
                })) || []
            } as Report;
        });
        setReports(reportsData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching reports:", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <ReportContext.Provider value={{ reports, loading }}>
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

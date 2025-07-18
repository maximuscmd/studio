
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { PlusCircle, Home } from 'lucide-react';
import type { Engineer } from '@/lib/schema';
import { EngineerCard } from '@/components/engineer-card';
import { EngineerActions } from '@/components/engineer-actions';
import { Skeleton } from '@/components/ui/skeleton';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, orderBy, Timestamp } from 'firebase/firestore';


export default function EngineerDataPage() {
  const [engineers, setEngineers] = useState<Engineer[]>([]);
  const [selectedEngineers, setSelectedEngineers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const engineersQuery = query(collection(db, 'engineers'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(engineersQuery, (querySnapshot) => {
        const engineersData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: data.createdAt ? (data.createdAt as Timestamp).toDate() : undefined,
                updatedAt: data.updatedAt ? (data.updatedAt as Timestamp).toDate() : undefined,
            } as Engineer
        });
        setEngineers(engineersData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching engineers:", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSelectEngineer = (engineerId: string, isSelected: boolean) => {
    if (isSelected) {
      setSelectedEngineers(prev => [...prev, engineerId]);
    } else {
      setSelectedEngineers(prev => prev.filter(id => id !== engineerId));
    }
  };
  
  const getSelectedEngineerData = () => {
    return engineers.filter(engineer => selectedEngineers.includes(engineer.id));
  };

  const renderLoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {[...Array(8)].map((_, i) => (
        <Card key={i}>
          <CardHeader className="pt-12">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );

  return (
    <main className="flex-1 p-6 md:p-8">
       <div className="flex items-center justify-between gap-4 mb-8">
         <div className="flex items-center gap-4">
            <Link href="/" passHref>
              <Button variant="outline" size="icon">
                <Home className="h-4 w-4" />
                <span className="sr-only">Home</span>
              </Button>
            </Link>
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Engineer Data</h1>
         </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Engineer List</CardTitle>
              <CardDescription>Manage your engineer data here. Select engineers to print or delete.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
                {selectedEngineers.length > 0 && (
                    <EngineerActions 
                        selectedEngineers={getSelectedEngineerData()} 
                        onEngineersDeleted={() => setSelectedEngineers([])}
                    />
                )}
                <Button asChild>
                    <Link href="/engineer-data/new">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        New Engineer
                    </Link>
                </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
             renderLoadingSkeleton()
          ) : engineers.length === 0 ? (
            <div className="text-center py-12">
                <p className="text-muted-foreground">No engineers added yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {engineers.map((engineer) => (
                <EngineerCard 
                  key={engineer.id} 
                  engineer={engineer}
                  isSelected={selectedEngineers.includes(engineer.id)}
                  onSelectChange={handleSelectEngineer}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      <div id="print-area-engineers" className="hidden print:block"></div>
    </main>
  );
}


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

const MOCK_ENGINEERS: Engineer[] = [
    {
        id: '1',
        firstName: 'Andi',
        lastName: 'Prasetyo',
        code: 'ENG-001',
        specialization: 'Mechanical Engineer',
        email: 'andi.p@example.com',
        phone: '081298765432',
        address: 'Jl. Merdeka No. 10, Jakarta'
    },
    {
        id: '2',
        firstName: 'Siti',
        lastName: 'Aisyah',
        code: 'ENG-002',
        specialization: 'Electrical Engineer',
        email: 'siti.a@example.com',
        phone: '081387654321',
        address: 'Jl. Pahlawan No. 20, Surabaya'
    }
];

export default function EngineerDataPage() {
  const [engineers, setEngineers] = useState<Engineer[]>([]);
  const [selectedEngineers, setSelectedEngineers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // TODO: Fetch data from database
    setEngineers(MOCK_ENGINEERS);
    setLoading(false);
  }, []);

  const handleSelectEngineer = (engineerId: string, isSelected: boolean) => {
    if (isSelected) {
      setSelectedEngineers(prev => [...prev, engineerId]);
    } else {
      setSelectedEngineers(prev => prev.filter(id => id !== engineerId));
    }
  };

  const onEngineersDeleted = (deletedEngineerIds: string[]) => {
    setEngineers(prevEngineers => prevEngineers.filter(engineer => !deletedEngineerIds.includes(engineer.id)));
    setSelectedEngineers(prevSelected => prevSelected.filter(id => !deletedEngineerIds.includes(id)));
  };

  const getSelectedEngineerData = () => {
    return engineers.filter(engineer => selectedEngineers.includes(engineer.id));
  };

  const renderLoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {[...Array(4)].map((_, i) => (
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
                        onEngineersDeleted={onEngineersDeleted}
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
                  onEngineerDeleted={onEngineersDeleted}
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

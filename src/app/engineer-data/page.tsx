
'use client';

import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { PlusCircle, Home } from 'lucide-react';
import { EngineerCard } from '@/components/engineer-card';
import { Skeleton } from '@/components/ui/skeleton';
import { useEngineers } from '@/contexts/engineer-context';

export default function EngineerDataPage() {
  const { engineers, loading } = useEngineers();

  const renderLoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {[...Array(8)].map((_, i) => (
        <Card key={i}>
          <CardHeader className="pt-6">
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
            <Link href="/dashboard" passHref>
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
              <CardDescription>Manage your engineer data here.</CardDescription>
            </div>
            <Button asChild>
                <Link href="/engineer-data/new">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    New Engineer
                </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading && engineers.length === 0 ? (
             renderLoadingSkeleton()
          ) : engineers.length === 0 ? (
            <div className="text-center py-12">
                <p className="text-muted-foreground">No engineers added yet. Click "New Engineer" to get started.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {engineers.map((engineer) => (
                <EngineerCard 
                  key={engineer.id} 
                  engineer={engineer}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

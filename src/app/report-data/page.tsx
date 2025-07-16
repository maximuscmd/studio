'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { PlusCircle, Home } from 'lucide-react';
import type { Report } from '@/lib/schema';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { Skeleton } from '@/components/ui/skeleton';

export default function ReportDataPage() {
  const [reports, setReports] = useLocalStorage<Report[]>('reports', []);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const renderLoadingSkeleton = () => (
     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(3)].map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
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
            <h1 className="font-headline text-3xl font-semibold tracking-tight">Report Data</h1>
         </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Report List</CardTitle>
              <CardDescription>Manage your reports here.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
                <Button asChild>
                    <Link href="/report-data/new">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        New Report
                    </Link>
                </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!isClient ? (
             renderLoadingSkeleton()
          ) : reports.length === 0 ? (
            <div className="text-center py-12">
                <p className="text-muted-foreground">No reports created yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* TODO: Create ReportCard component */}
              {reports.map((report) => (
                <Card key={report.id}>
                    <CardHeader>
                        <CardTitle>{report.title}</CardTitle>
                        <CardDescription>{report.reportNumber || 'No number'}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p>Date: {new Date(report.reportDate).toLocaleDateString()}</p>
                    </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

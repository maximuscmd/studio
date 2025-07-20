
'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Home, Folder, ArrowLeft } from 'lucide-react';
import { useReports } from '@/contexts/report-context';
import { Skeleton } from '@/components/ui/skeleton';

export default function ReportArchivePage() {
  const { reports, loading } = useReports();

  const archivedClients = useMemo(() => {
    if (loading) return [];
    const archivedReports = reports.filter(r => r.isArchived);
    const clientMap = new Map<string, { name: string, count: number }>();

    archivedReports.forEach(report => {
      const clientName = report.clientName;
      if (clientMap.has(clientName)) {
        clientMap.get(clientName)!.count++;
      } else {
        clientMap.set(clientName, { name: clientName, count: 1 });
      }
    });

    return Array.from(clientMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [reports, loading]);

  const renderLoadingSkeleton = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {[...Array(8)].map((_, i) => (
         <Skeleton key={i} className="h-28 w-full" />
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
             <Link href="/report-data" passHref>
              <Button variant="outline" size="icon">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back to Reports</span>
              </Button>
            </Link>
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Report Data Archive</h1>
         </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Archived Reports by Client</CardTitle>
          <CardDescription>Select a client to view their archived reports.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? renderLoadingSkeleton() : (
            archivedClients.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {archivedClients.map(client => (
                  <Link 
                    key={client.name} 
                    href={`/report-data/archive/${encodeURIComponent(client.name)}`}
                    className="block hover:shadow-lg transition-shadow rounded-lg"
                  >
                    <div className="border bg-card text-card-foreground p-4 rounded-lg h-full flex flex-col justify-between">
                      <div className="flex items-start gap-3">
                        <Folder className="h-8 w-8 text-primary mt-1" />
                        <div className="flex-1">
                          <p className="font-semibold">{client.name}</p>
                          <p className="text-sm text-muted-foreground">{client.count} report(s)</p>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                  <Folder className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-2 text-sm font-medium text-foreground">No Archived Reports</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Archive reports from the main list to see them here.</p>
              </div>
            )
          )}
        </CardContent>
      </Card>
    </main>
  );
}

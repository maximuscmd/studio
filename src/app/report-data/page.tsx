
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { PlusCircle, Home, Trash2, Building, Calendar, Briefcase, Pencil, Eye, HardHat, Clock } from 'lucide-react';
import type { Report } from '@/lib/schema';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';

export default function ReportDataPage() {
  const [reports, setReports] = useLocalStorage<Report[]>('reports', []);
  const [isClient, setIsClient] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleDelete = (reportId: string, clientName: string) => {
    if (confirm(`Are you sure you want to delete the report for "${clientName}"?`)) {
      setReports(reports.filter(r => r.id !== reportId));
      toast({
        title: 'Report Deleted',
        description: `The report for "${clientName}" has been deleted.`,
      });
    }
  };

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
           <CardFooter>
             <Skeleton className="h-8 w-24" />
          </CardFooter>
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
         <div>
            <Button asChild>
                <Link href="/report-data/new">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    New Report
                </Link>
            </Button>
         </div>
      </div>

      <Card>
        <CardHeader>
            <CardTitle>Report List</CardTitle>
            <CardDescription>Manage and view your reports here.</CardDescription>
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
              {reports.slice().reverse().map((report) => {
                const firstWork = report.works && report.works.length > 0 ? report.works[0] : null;
                return (
                  <Card key={report.id} className="flex flex-col">
                    <CardHeader>
                      <CardTitle className="hover:underline">
                        <Link href={`/report-data/${report.id}`}>{firstWork?.title || 'Report'}</Link>
                      </CardTitle>
                      {report.reportCode && <CardDescription>Report Code: {report.reportCode}</CardDescription>}
                    </CardHeader>
                     <CardFooter className="flex justify-end gap-2 !p-3 !pt-0">
                       <Button variant="outline" size="sm" asChild>
                         <Link href={`/report-data/${report.id}`}>
                          <Eye className="mr-2 h-4 w-4" />
                          Preview
                         </Link>
                      </Button>
                      <Button variant="secondary" size="sm" asChild>
                         <Link href={`/report-data/${report.id}/edit`}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                         </Link>
                      </Button>
                      <Button variant="destructive" size="sm" onClick={() => handleDelete(report.id, report.clientName)}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </Button>
                    </CardFooter>
                    <Separator className="mb-4"/>
                    <CardContent className="flex-grow space-y-4 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                          <Calendar className="h-4 w-4"/>
                          <span>{format(new Date(report.date), 'PPP')}</span>
                      </div>
                       <div className="flex items-start gap-2">
                          <Building className="h-4 w-4 mt-0.5 text-muted-foreground"/>
                          <div>
                              <p className="font-semibold text-foreground">{report.clientName}</p>
                              {report.client && <p className="text-muted-foreground">{report.client.email || 'No email'}</p>}
                          </div>
                      </div>
                       {firstWork?.machineName && (
                          <div className="flex items-start gap-2">
                              <HardHat className="h-4 w-4 mt-0.5 text-muted-foreground"/>
                              <div>
                                  <p className="font-semibold text-foreground">{firstWork.machineName}</p>
                              </div>
                          </div>
                      )}
                       {(firstWork?.startTime || firstWork?.endTime) && (
                          <div className="flex items-start gap-2">
                              <Clock className="h-4 w-4 mt-0.5 text-muted-foreground"/>
                              <div>
                                  <p className="font-semibold text-foreground">{firstWork.startTime || 'N/A'} - {firstWork.endTime || 'N/A'}</p>
                                  {firstWork.totalTime && <p className="text-muted-foreground">Total: {firstWork.totalTime}</p>}
                              </div>
                          </div>
                      )}
                      {report.engineers && report.engineers.length > 0 && (
                          <div className="flex items-start gap-2">
                              <Briefcase className="h-4 w-4 mt-0.5 text-muted-foreground"/>
                               <div>
                                  <p className="font-semibold text-foreground">Engineer</p>
                                  <ul className="text-muted-foreground list-disc pl-4">
                                      {report.engineers.map((e, index) => (
                                        <li key={index}>
                                          {`${e.firstName} ${e.lastName || ''}`}
                                          {e.specialization && ` (${e.specialization})`}
                                        </li>
                                      ))}
                                  </ul>
                              </div>
                          </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

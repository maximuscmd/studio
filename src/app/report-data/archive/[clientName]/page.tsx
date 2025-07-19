
'use client';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Home, ArrowLeft, Building, Calendar, Briefcase, Eye, HardHat, Clock, Loader2, ArchiveRestore } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useReports } from '@/contexts/report-context';
import type { Report } from '@/lib/schema';

const safeFormatDate = (date: any) => {
    try {
        const d = date instanceof Date ? date : new Date(date);
        if (isNaN(d.getTime())) return 'Invalid date';
        return format(d, 'PPP');
    } catch {
        return 'No date';
    }
}

export default function ArchivedClientReportsPage() {
  const params = useParams();
  const { reports, loading, setReportArchived } = useReports();
  const { toast } = useToast();
  const [isUnarchivingId, setIsUnarchivingId] = useState<string | null>(null);

  const clientName = useMemo(() => {
    const name = Array.isArray(params.clientName) ? params.clientName[0] : params.clientName;
    return decodeURIComponent(name || '');
  }, [params.clientName]);

  const clientReports = useMemo(() => {
    if (loading) return [];
    return reports.filter(r => r.isArchived && r.clientName === clientName);
  }, [reports, clientName, loading]);

  const handleUnarchive = useCallback(async (reportId: string) => {
    const reportToUnarchive = reports.find(r => r.id === reportId);
    if (!reportToUnarchive) return;
    
    setIsUnarchivingId(reportId);
    try {
        await setReportArchived(reportId, false);
        toast({
            title: "Report Restored",
            description: `The report for "${reportToUnarchive.clientName}" has been restored to the main list.`
        });
    } catch (error) {
        console.error("Error unarchiving report: ", error);
    } finally {
        setIsUnarchivingId(null);
    }
  }, [reports, setReportArchived, toast]);
  
  const renderLoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(3)].map((_, i) => (
        <Card key={i}><CardContent className="p-6"><Skeleton className="h-48 w-full" /></CardContent></Card>
      ))}
    </div>
  );

  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
            <Link href="/" passHref>
              <Button variant="outline" size="icon"><Home className="h-4 w-4" /></Button>
            </Link>
            <Link href="/report-data/archive" passHref>
              <Button variant="outline" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
            </Link>
            <div>
              <p className="text-sm text-muted-foreground">Archive</p>
              <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">{clientName}</h1>
            </div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Archived Reports</CardTitle>
          <CardDescription>
            Showing {clientReports.length} archived report(s) for {clientName}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? renderLoadingSkeleton() : (
            clientReports.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {clientReports.map((report) => {
                  const firstWork = report.works?.[0];
                  return (
                    <Card key={report.id} className="flex flex-col relative">
                      <CardHeader>
                        <CardTitle className="hover:underline">
                          <Link href={`/report-data/${report.id}`}>{report.title || 'Report'}</Link>
                        </CardTitle>
                        {report.reportCode && <CardDescription>Code: {report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode}</CardDescription>}
                      </CardHeader>
                      <CardContent className="flex-grow space-y-4 text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                            <Calendar className="h-4 w-4"/>
                            <span>{safeFormatDate(report.date)}</span>
                        </div>
                        {firstWork?.machineName && (
                            <div className="flex items-start gap-2">
                                <HardHat className="h-4 w-4 mt-0.5 text-muted-foreground"/>
                                <p className="font-semibold text-foreground">{firstWork.machineName}</p>
                            </div>
                        )}
                        {firstWork?.engineer && (
                            <div className="flex items-start gap-2">
                                <Briefcase className="h-4 w-4 mt-0.5 text-muted-foreground"/>
                                <p className="font-semibold text-foreground">{firstWork.engineer.firstName} {firstWork.engineer.lastName || ''}</p>
                            </div>
                        )}
                      </CardContent>
                      <CardContent className="flex justify-end gap-2 !p-3">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/report-data/${report.id}`}><Eye className="mr-2 h-4 w-4" />Preview</Link>
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => handleUnarchive(report.id)} disabled={isUnarchivingId === report.id}>
                          {isUnarchivingId === report.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ArchiveRestore className="mr-2 h-4 w-4" />}
                          Restore
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No archived reports found for this client.</p>
                <Button variant="outline" asChild className="mt-4">
                  <Link href="/report-data/archive"><ArrowLeft className="mr-2 h-4 w-4"/>Back to Archive</Link>
                </Button>
              </div>
            )
          )}
        </CardContent>
      </Card>
    </main>
  );
}

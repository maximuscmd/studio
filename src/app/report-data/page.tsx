
'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { PlusCircle, Home, Building, Calendar, Briefcase, Eye, HardHat, Clock, Archive, Pencil, Trash2, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import type { Report } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { ReportActions } from '@/components/report-actions';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/contexts/auth-context';

const safeFormatDate = (date: any) => {
    try {
        const d = date instanceof Date ? date : new Date(date);
        if (isNaN(d.getTime())) return 'Invalid date';
        return format(d, 'PPP');
    } catch {
        return 'No date';
    }
}

const ReportCard = ({ report, isSelected, onSelectionChange }: { report: Report; isSelected: boolean; onSelectionChange: (reportId: string, checked: boolean) => void; }) => {
    const { deleteReport, setReportArchived } = useReports();
    const { toast } = useToast();
    const [isDeleting, setIsDeleting] = useState(false);
    const [isArchiving, setIsArchiving] = useState(false);
    
    const handleArchive = async () => {
        setIsArchiving(true);
        try {
          await setReportArchived(report.id, true);
          toast({ title: 'Report Archived', description: `Report for "${report.clientName}" has been archived.` });
        } catch (error) {
           console.error("Error archiving report: ", error);
           toast({ title: 'Error', description: 'Failed to archive report.', variant: 'destructive' });
        } finally {
           setIsArchiving(false);
        }
    }
    
    const firstWork = report.works && report.works.length > 0 ? report.works[0] : null;
    
    return (
        <Card className={`flex flex-col relative hover:shadow-lg transition-shadow ${isSelected ? 'ring-2 ring-primary' : ''}`}>
           <div className="absolute top-3 left-3 z-10">
                <Checkbox
                    checked={isSelected}
                    onCheckedChange={(checked) => onSelectionChange(report.id, !!checked)}
                    aria-label={`Select report ${report.title}`}
                    className="bg-background"
                />
            </div>
          <CardHeader className="pt-8">
              <Link href={`/report-data/${report.id}`} className="hover:underline">
              <CardTitle>{report.title || 'Report'}</CardTitle>
            </Link>
            {report.reportCode && <CardDescription>Report Code: {report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode}</CardDescription>}
          </CardHeader>
          <CardContent className="flex-grow space-y-4 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="h-4 w-4"/>
                <span>{safeFormatDate(report.date)}</span>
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
            {firstWork && firstWork.engineer && (
                <div className="flex items-start gap-2">
                    <Briefcase className="h-4 w-4 mt-0.5 text-muted-foreground"/>
                      <div>
                        <p className="font-semibold text-foreground">{firstWork.engineer.firstName} {firstWork.engineer.lastName || ''}</p>
                        {firstWork.engineer.specialization && <p className="text-xs text-muted-foreground">{firstWork.engineer.specialization}</p>}
                    </div>
                </div>
            )}
          </CardContent>
           <CardFooter className="flex flex-wrap justify-end gap-2 !p-3 !pt-0 mt-4">
              <Button variant="outline" size="icon" asChild>
                <Link href={`/report-data/${report.id}`}>
                    <Eye className="h-4 w-4" />
                    <span className="sr-only">Preview</span>
                </Link>
              </Button>
              <Button variant="secondary" size="icon" asChild>
                <Link href={`/report-data/${report.id}/edit`}>
                    <Pencil className="h-4 w-4" />
                    <span className="sr-only">Edit</span>
                </Link>
              </Button>
              <Button variant="secondary" size="icon" onClick={handleArchive} disabled={isArchiving}>
                 {isArchiving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
                 <span className="sr-only">Archive</span>
              </Button>
           </CardFooter>
        </Card>
    );
}

export default function ReportDataPage() {
  const { reports, loading } = useReports();
  const { authenticatedTechnician } = useAuth();
  const [selectedReports, setSelectedReports] = useState<Report[]>([]);

  const handleSelectionChange = (reportId: string, checked: boolean) => {
    setSelectedReports(prev => {
        if (checked) {
            const reportToAdd = reports.find(r => r.id === reportId);
            return reportToAdd ? [...prev, reportToAdd] : prev;
        } else {
            return prev.filter(r => r.id !== reportId);
        }
    });
  };

  const clearSelection = () => setSelectedReports([]);

  const filteredReports = useMemo(() => {
    if (loading) return [];
    if (authenticatedTechnician) {
      return reports.filter(r => r.ownerId === authenticatedTechnician.id);
    }
    return reports;
  }, [reports, authenticatedTechnician, loading]);

  const renderLoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(6)].map((_, i) => (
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
             <Skeleton className="h-8 w-full" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
  
  const activeReports = filteredReports.filter(r => !r.isArchived);
  const selectedReportIds = new Set(selectedReports.map(r => r.id));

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
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Report Data</h1>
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
                {selectedReports.length > 0 ? (
                    <ReportActions 
                        selectedReports={selectedReports}
                        onActionComplete={clearSelection}
                    />
                ) : (
                    <>
                        <Button asChild>
                            <Link href="/report-data/archive">
                                <Archive className="mr-2 h-4 w-4" />
                                Archive
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href="/report-data/new">
                                <PlusCircle className="mr-2 h-4 w-4" />
                                New Report
                            </Link>
                        </Button>
                    </>
                )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading && reports.length === 0 ? (
             renderLoadingSkeleton()
          ) : activeReports.length === 0 ? (
            <div className="text-center py-12">
                <p className="text-muted-foreground">No active reports. Check the archive or create a new one.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeReports.map((report) => (
                  <ReportCard 
                    key={report.id}
                    report={report}
                    isSelected={selectedReportIds.has(report.id)}
                    onSelectionChange={handleSelectionChange}
                  />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

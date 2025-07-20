
'use client';

import { useReducer, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { PlusCircle, Home, Building, Calendar, Briefcase, Eye, HardHat, Clock, Archive, Pencil, Trash2, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import type { Report } from '@/lib/schema';
import { Checkbox } from '@/components/ui/checkbox';
import { ReportActions } from '@/components/report-actions';
import { useToast } from '@/hooks/use-toast';

const LOCAL_STORAGE_KEY = 'selectedReportIds';

type State = {
  selectedReportIds: Set<string>;
};

type Action =
  | { type: 'TOGGLE_REPORT'; reportId: string }
  | { type: 'SET_STATE'; state: Pick<State, 'selectedReportIds'> }
  | { type: 'RESET_SELECTION' };

function reportReducer(state: State, action: Action): State {
  switch (action.type) {
    case 'TOGGLE_REPORT': {
      const newSelectedIds = new Set(state.selectedReportIds);
      if (newSelectedIds.has(action.reportId)) {
        newSelectedIds.delete(action.reportId);
      } else {
        newSelectedIds.add(action.reportId);
      }
      return { ...state, selectedReportIds: newSelectedIds };
    }
    case 'SET_STATE': {
      return { ...state, selectedReportIds: action.state.selectedReportIds };
    }
    case 'RESET_SELECTION': {
      return { ...state, selectedReportIds: new Set() };
    }
    default:
      return state;
  }
}

const safeFormatDate = (date: any) => {
    try {
        const d = date instanceof Date ? date : new Date(date);
        if (isNaN(d.getTime())) return 'Invalid date';
        return format(d, 'PPP');
    } catch {
        return 'No date';
    }
}

const ReportCard = ({ report }: { report: Report }) => {
    const { deleteReport, setReportArchived } = useReports();
    const { toast } = useToast();
    const [isDeleting, setIsDeleting] = useState(false);
    const [isArchiving, setIsArchiving] = useState(false);
    
    const handleDelete = async () => {
      if (confirm(`Are you sure you want to delete this report for ${report.clientName}?`)) {
        setIsDeleting(true);
        try {
          await deleteReport(report.id);
          toast({ title: 'Report Deleted', description: `Report for "${report.clientName}" has been deleted.` });
        } catch (error) {
           console.error("Error deleting report: ", error);
           toast({ title: 'Error', description: 'Failed to delete report.', variant: 'destructive' });
        } finally {
            // No need to set isDeleting to false as the component will be unmounted
        }
      }
    };
    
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
        <Card className="flex flex-col relative hover:shadow-lg transition-shadow">
          <CardHeader className="pt-12">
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
           <CardFooter className="flex justify-end gap-2 !p-3 !pt-0 mt-4">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/report-data/${report.id}`}><Eye className="mr-2 h-4 w-4" />Preview</Link>
              </Button>
              <Button variant="secondary" size="sm" asChild>
                <Link href={`/report-data/${report.id}/edit`}><Pencil className="mr-2 h-4 w-4" />Edit</Link>
              </Button>
              <Button variant="secondary" size="sm" onClick={handleArchive} disabled={isArchiving}>
                 {isArchiving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Archive className="mr-2 h-4 w-4" />}
                 Archive
              </Button>
              <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                Delete
              </Button>
           </CardFooter>
        </Card>
    );
}

export default function ReportDataPage() {
  const { reports, loading } = useReports();
  const [state, dispatch] = useReducer(reportReducer, {
    selectedReportIds: new Set(),
  });

  useEffect(() => {
    try {
        const storedIds = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (storedIds) {
            dispatch({ type: 'SET_STATE', state: { selectedReportIds: new Set(JSON.parse(storedIds)) } });
        }
    } catch (error) {
        console.error("Failed to parse selected reports from localStorage", error);
    }
  }, []);

  useEffect(() => {
    try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(Array.from(state.selectedReportIds)));
    } catch (error) {
        console.error("Failed to save selected reports to localStorage", error);
    }
  }, [state.selectedReportIds]);
  
  const handleSelectReport = (reportId: string) => {
    dispatch({ type: 'TOGGLE_REPORT', reportId });
  };

  const getSelectedReportData = (): Report[] => {
    return reports.filter(report => state.selectedReportIds.has(report.id));
  };
  
  const onActionComplete = () => {
    dispatch({ type: 'RESET_SELECTION' });
  };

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
  
  const activeReports = reports.filter(r => !r.isArchived);
  const selectedReportsData = getSelectedReportData();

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
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Report Data</h1>
         </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Report List</CardTitle>
              <CardDescription>Manage your reports here. Select reports to perform actions.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
                {state.selectedReportIds.size > 0 && (
                  <ReportActions 
                    selectedReports={selectedReportsData}
                    onReportsDeleted={onActionComplete}
                    onReportsArchived={onActionComplete}
                  />
                )}
               <Button asChild variant="outline">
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
                  <div key={report.id} className="relative">
                     <div className="absolute top-4 left-4 z-10">
                        <Checkbox
                          checked={state.selectedReportIds.has(report.id)}
                          onCheckedChange={() => handleSelectReport(report.id)}
                          aria-label={`Select report ${report.title}`}
                        />
                      </div>
                      <ReportCard report={report} />
                  </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

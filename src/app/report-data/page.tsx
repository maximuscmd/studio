
'use client';

import { useReducer, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { PlusCircle, Home, Trash2, Building, Calendar, Briefcase, Pencil, Eye, HardHat, Clock, Loader2, Archive } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useReports } from '@/contexts/report-context';
import type { Report } from '@/lib/schema';
import { Checkbox } from '@/components/ui/checkbox';
import { ReportActions } from '@/components/report-actions';

const LOCAL_STORAGE_KEY = 'selectedReportIds';

type State = {
  selectedReportIds: Set<string>;
  isDeletingId: string | null;
  isArchivingId: string | null;
};

type Action =
  | { type: 'TOGGLE_REPORT'; reportId: string }
  | { type: 'SET_STATE'; state: Pick<State, 'selectedReportIds'> }
  | { type: 'RESET_SELECTION' }
  | { type: 'START_DELETE'; reportId: string }
  | { type: 'FINISH_DELETE' }
  | { type: 'START_ARCHIVE'; reportId: string }
  | { type: 'FINISH_ARCHIVE' };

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
    case 'START_DELETE':
      return { ...state, isDeletingId: action.reportId };
    case 'FINISH_DELETE':
      return { ...state, isDeletingId: null };
    case 'START_ARCHIVE':
      return { ...state, isArchivingId: action.reportId };
    case 'FINISH_ARCHIVE':
      return { ...state, isArchivingId: null };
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

export default function ReportDataPage() {
  const { reports, loading, deleteReport, setReportArchived } = useReports();
  const [state, dispatch] = useReducer(reportReducer, {
    selectedReportIds: new Set(),
    isDeletingId: null,
    isArchivingId: null,
  });
  const { toast } = useToast();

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
              <CardDescription>Manage your reports here. Create, view, edit, or delete reports.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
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
              {activeReports.map((report) => {
                const firstWork = report.works && report.works.length > 0 ? report.works[0] : null;
                const isProcessing = state.isDeletingId === report.id || state.isArchivingId === report.id;
                return (
                  <Card key={report.id} className="flex flex-col relative">
                     <div className="absolute top-4 left-4 z-10">
                        <Checkbox
                          checked={state.selectedReportIds.has(report.id)}
                          onCheckedChange={() => handleSelectReport(report.id)}
                          aria-label={`Select report ${report.title}`}
                        />
                      </div>
                    <CardHeader className="pt-12">
                      <CardTitle className="hover:underline">
                        <Link href={`/report-data/${report.id}`}>{report.title || 'Report'}</Link>
                      </CardTitle>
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
                                  <ul className="text-muted-foreground">
                                      {firstWork.engineer.specialization && ` (${firstWork.engineer.specialization})`}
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


'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { PlusCircle, Home, Trash2, Building, Calendar, Briefcase, Pencil, Eye, HardHat, Clock, Loader2 } from 'lucide-react';
import type { Report } from '@/lib/schema';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import { ReportActions } from '@/components/report-actions';
import { db, storage } from '@/lib/firebase';
import { collection, onSnapshot, doc, deleteDoc, Timestamp, query, orderBy } from 'firebase/firestore';
import { ref, deleteObject } from "firebase/storage";

export default function ReportDataPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedReports, setSelectedReports] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const reportsQuery = query(collection(db, 'reports'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(reportsQuery, (querySnapshot) => {
        const reportsData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                date: (data.date as Timestamp).toDate(),
                createdAt: data.createdAt ? (data.createdAt as Timestamp).toDate() : new Date(),
                updatedAt: data.updatedAt ? (data.updatedAt as Timestamp).toDate() : undefined,
                works: data.works?.map((work: any) => ({
                    ...work,
                    date: work.date ? (work.date as Timestamp).toDate() : new Date()
                })) || []
            } as Report;
        });
        setReports(reportsData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching reports:", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSelectReport = (reportId: string, isSelected: boolean) => {
    if (isSelected) {
      setSelectedReports(prev => [...prev, reportId]);
    } else {
      setSelectedReports(prev => prev.filter(id => id !== reportId));
    }
  };
  
  const getSelectedReportData = () => {
    return reports.filter(report => selectedReports.includes(report.id));
  };
  
  const handleDelete = async (reportId: string) => {
    const reportToDelete = reports.find(r => r.id === reportId);
    if (!reportToDelete) return;

    if (confirm(`Are you sure you want to delete the report for "${reportToDelete.clientName}"?`)) {
       setIsDeletingId(reportId);
       try {
            // Delete attachments from Firebase Storage
            for (const work of reportToDelete.works) {
              if (work.attachments) {
                for (const attachment of work.attachments) {
                  if (attachment.path) {
                    const fileRef = ref(storage, attachment.path);
                    await deleteObject(fileRef);
                  }
                }
              }
            }
            // Delete report document from Firestore
            await deleteDoc(doc(db, 'reports', reportId));

            toast({
                title: "Report Deleted",
                description: `The report for "${reportToDelete.clientName}" has been deleted.`
            });
            // The onSnapshot listener will automatically update the UI
        } catch (error) {
            toast({
                title: "Error Deleting Report",
                description: "An unexpected error occurred.",
                variant: 'destructive',
            });
            console.error("Error deleting document: ", error);
        } finally {
            setIsDeletingId(null);
        }
    }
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
              <CardDescription>Manage your reports here. Select reports to delete.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {selectedReports.length > 0 && (
                <ReportActions
                  selectedReports={getSelectedReportData()}
                  onReportsDeleted={() => setSelectedReports([])}
                />
              )}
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
          {loading ? (
             renderLoadingSkeleton()
          ) : reports.length === 0 ? (
            <div className="text-center py-12">
                <p className="text-muted-foreground">No reports created yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {reports.map((report) => {
                const firstWork = report.works && report.works.length > 0 ? report.works[0] : null;
                return (
                  <Card key={report.id} className="flex flex-col relative">
                    <div className="absolute top-4 left-4 z-10">
                      <Checkbox
                        checked={selectedReports.includes(report.id)}
                        onCheckedChange={(checked) => handleSelectReport(report.id, !!checked)}
                        aria-label={`Select report for ${report.clientName}`}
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
                     <CardFooter className="flex justify-end gap-2 !p-3 mt-4">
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
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        onClick={() => handleDelete(report.id)}
                        disabled={isDeletingId === report.id}
                      >
                        {isDeletingId === report.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                        Delete
                      </Button>
                    </CardFooter>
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

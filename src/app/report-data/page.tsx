
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { PlusCircle, Home, Trash2, Building, Calendar, Briefcase, Pencil, Eye, HardHat, Clock } from 'lucide-react';
import type { Report } from '@/lib/schema';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { ReportActions } from '@/components/report-actions';

const MOCK_REPORTS: Report[] = [
    {
        id: '1',
        title: 'Laporan Perbaikan Mingguan',
        reportCode: 'REP-20230501',
        date: new Date('2023-05-01'),
        clientName: 'PT. Teknologi Maju',
        client: {
            id: '1',
            name: 'PT. Teknologi Maju',
            code: 'TM-001',
            email: 'contact@teknologimaju.com',
            phone: '081234567890',
            address: 'Jl. Jenderal Sudirman No. 1, Jakarta',
            contactPersons: []
        },
        works: [
            {
                date: new Date('2023-05-01'),
                machineName: 'Mesin CNC-01',
                content: 'Perbaikan pada spindle utama. Penggantian bearing.',
                startTime: '09:00',
                endTime: '12:00',
                totalTime: '3h 0m',
                engineer: {
                    id: '1',
                    firstName: 'Andi',
                    lastName: 'Prasetyo',
                    specialization: 'Mechanical Engineer'
                },
                attachments: []
            }
        ],
        signature: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
    },
     {
        id: '2',
        title: 'Instalasi Panel Listrik',
        reportCode: 'REP-20230503',
        date: new Date('2023-05-03'),
        clientName: 'CV. Solusi Prima',
        client: {
            id: '2',
            name: 'CV. Solusi Prima',
            code: 'SP-002',
            email: 'info@solusiprima.co.id',
            phone: '082345678901',
            address: 'Jl. MH Thamrin No. 3, Bandung',
            contactPersons: []
        },
        works: [
            {
                date: new Date('2023-05-03'),
                machineName: 'Panel Utama Gedung B',
                content: 'Instalasi dan commissioning panel listrik utama.',
                startTime: '10:00',
                endTime: '16:00',
                totalTime: '6h 0m',
                engineer: {
                    id: '2',
                    firstName: 'Siti',
                    lastName: 'Aisyah',
                    specialization: 'Electrical Engineer'
                },
                attachments: []
            }
        ],
        signature: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
    }
];

export default function ReportDataPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedReports, setSelectedReports] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    // TODO: Fetch data from database
    setReports(MOCK_REPORTS);
    setLoading(false);
  }, []);

  const handleSelectReport = (reportId: string, isSelected: boolean) => {
    if (isSelected) {
      setSelectedReports(prev => [...prev, reportId]);
    } else {
      setSelectedReports(prev => prev.filter(id => id !== reportId));
    }
  };

  const onReportsDeleted = (deletedReportIds: string[]) => {
    setReports(prevReports => prevReports.filter(report => !deletedReportIds.includes(report.id)));
    setSelectedReports(prevSelected => prevSelected.filter(id => !deletedReportIds.includes(id)));
  };

  const getSelectedReportData = () => {
    return reports.filter(report => selectedReports.includes(report.id));
  };
  
  const handleDelete = (reportId: string) => {
    const reportToDelete = reports.find(r => r.id === reportId);
    if (!reportToDelete) return;

    if (confirm(`Are you sure you want to delete the report for "${reportToDelete.clientName}"?`)) {
        // TODO: Delete from database
        console.log("Deleting report:", reportId);
        onReportsDeleted([reportId]);
        toast({
            title: "Report Deleted",
            description: `The report for "${reportToDelete.clientName}" has been deleted.`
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
                  onReportsDeleted={onReportsDeleted}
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
              {reports.slice().reverse().map((report) => {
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
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        onClick={() => handleDelete(report.id)}
                      >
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

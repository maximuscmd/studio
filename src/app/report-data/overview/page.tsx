
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { PlusCircle, Archive, ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useReports } from '@/contexts/report-context';
import type { Report } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { ReportActions } from '@/components/report-actions';
import { ReportCard } from '@/components/report-card';
import { useAuth } from '@/contexts/auth-context';

export default function ReportOverviewPage() {
  const { reports, loading } = useReports();
  const { isAdmin, authenticatedTechnician } = useAuth();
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
  const selectedReportIds = new Set(selectedReports.map(r => r.id));

  const canPerformBulkActions = isAdmin || !!authenticatedTechnician;

  return (
    <main className="flex-1 p-6 md:p-8">
       <div className="flex items-center justify-between gap-4 mb-8">
         <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
              <Link href="/report-data">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back</span>
              </Link>
            </Button>
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Job Report</h1>
         </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Active Reports</CardTitle>
              <CardDescription>Manage your active service reports here.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
                {canPerformBulkActions && selectedReports.length > 0 ? (
                  <ReportActions 
                    selectedReports={selectedReports}
                    onActionComplete={clearSelection}
                    context="active"
                  />
                ) : (
                  <>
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
                  </>
                )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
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
                    showAdminActions={canPerformBulkActions}
                  />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

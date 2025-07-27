
'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { PlusCircle, Archive, Home, Search, User } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useReports } from '@/contexts/report-context';
import type { Report } from '@/lib/schema';
import { ReportActions } from '@/components/report-actions';
import { ReportCard } from '@/components/report-card';
import { useAuth } from '@/contexts/auth-context';
import { useEngineers } from '@/contexts/engineer-context';
import { Input } from '@/components/ui/input';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';

const LAST_VIEW_KEY = 'report_overview_last_view';

export default function ReportOverviewPage() {
  const { reports, loading: reportsLoading } = useReports();
  const { engineers, loading: engineersLoading } = useEngineers();
  const { isAdmin, authenticatedTechnician, authenticatedClient } = useAuth();
  const [selectedReports, setSelectedReports] = useState<Report[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [newReportIds, setNewReportIds] = useState<Set<string>>(new Set());

  const loading = reportsLoading || engineersLoading;

  // Effect to identify new/updated reports for admin
  useEffect(() => {
    if (isAdmin && !loading && reports.length > 0) {
      const lastViewTimestamp = localStorage.getItem(LAST_VIEW_KEY);
      const now = new Date().getTime();

      if (lastViewTimestamp) {
        const lastViewDate = parseInt(lastViewTimestamp, 10);
        const updatedIds = new Set<string>();
        reports.forEach(report => {
          const reportDate = new Date(report.updatedAt || report.createdAt).getTime();
          if (reportDate > lastViewDate) {
            updatedIds.add(report.id);
          }
        });
        setNewReportIds(updatedIds);
      }
      
      // Set the new timestamp for the next visit. Using a cleanup function ensures this runs on unmount.
      return () => {
        localStorage.setItem(LAST_VIEW_KEY, now.toString());
      };
    }
  }, [isAdmin, loading, reports]);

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

  const filteredAndSearchedReports = useMemo(() => {
    let activeReports = reports.filter(r => !r.isArchived);

    // Client View: Only see reports for their company
    if (authenticatedClient) {
        activeReports = activeReports.filter(report => report.client?.id === authenticatedClient.client.id);
    }
    
    // Technician View: Only see reports they own
    if (authenticatedTechnician && !isAdmin) {
        activeReports = activeReports.filter(report => report.ownerId === authenticatedTechnician.id);
    }

    if (searchQuery) {
        const lowercasedQuery = searchQuery.toLowerCase();
        activeReports = activeReports.filter(report => 
            report.client?.code?.toLowerCase().includes(lowercasedQuery) ||
            report.clientName?.toLowerCase().includes(lowercasedQuery) ||
            report.title?.toLowerCase().includes(lowercasedQuery) ||
            report.works.some(w => w.engineer?.firstName?.toLowerCase().includes(lowercasedQuery))
        );
    }
    return activeReports;
  }, [reports, searchQuery, authenticatedClient, authenticatedTechnician, isAdmin]);
  
  const reportsByEngineer = useMemo(() => {
    if (!isAdmin) return {};
    
    return filteredAndSearchedReports.reduce((acc, report) => {
      const ownerId = report.ownerId || 'unassigned';
      if (!acc[ownerId]) {
        acc[ownerId] = [];
      }
      acc[ownerId].push(report);
      return acc;
    }, {} as Record<string, Report[]>);

  }, [filteredAndSearchedReports, isAdmin]);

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
  
  const selectedReportIds = new Set(selectedReports.map(r => r.id));
  const canPerformBulkActions = isAdmin || !!authenticatedTechnician;

  const getEngineerName = (engineerId: string) => {
    if (engineerId === 'unassigned') return 'Unassigned Reports';
    const engineer = engineers.find(e => e.id === engineerId);
    return engineer ? `${engineer.firstName} ${engineer.lastName || ''}` : `Unknown Engineer (${engineerId.substring(0,6)})`;
  };

  const AdminView = () => (
    <Accordion type="multiple" className="w-full space-y-2">
        {Object.keys(reportsByEngineer).length > 0 ? Object.keys(reportsByEngineer).map(engineerId => {
            const engineerReports = reportsByEngineer[engineerId];
            const hasNewUpdates = engineerReports.some(r => newReportIds.has(r.id));

            return (
            <AccordionItem value={engineerId} key={engineerId} className="border-b-0">
                <Card className="bg-muted/30">
                  <AccordionTrigger className="hover:bg-muted/50 px-4 rounded-md">
                      <div className="flex items-center gap-3">
                          {hasNewUpdates && <div className="h-2 w-2 rounded-full bg-primary" title="New updates"></div>}
                          <User className="h-5 w-5 text-primary" />
                          <span className="font-semibold text-foreground">{getEngineerName(engineerId)}</span>
                          <Badge variant="secondary">{engineerReports.length} report{engineerReports.length > 1 ? 's' : ''}</Badge>
                      </div>
                  </AccordionTrigger>
                  <AccordionContent className="p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                           {engineerReports.map((report) => (
                              <ReportCard 
                                key={report.id}
                                report={report}
                                isSelected={selectedReportIds.has(report.id)}
                                onSelectionChange={handleSelectionChange}
                                showAdminActions={canPerformBulkActions}
                                isNew={newReportIds.has(report.id)}
                              />
                          ))}
                      </div>
                  </AccordionContent>
                </Card>
            </AccordionItem>
            )
        }) : (
            <div className="text-center py-12">
                <p className="text-muted-foreground">
                  {searchQuery ? 'No reports found for your search.' : 'No active reports.'}
                </p>
            </div>
        )}
    </Accordion>
  );

  const NonAdminView = () => (
    <>
      {filteredAndSearchedReports.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAndSearchedReports.map((report) => (
                <ReportCard 
                  key={report.id}
                  report={report}
                  isSelected={selectedReportIds.has(report.id)}
                  onSelectionChange={handleSelectionChange}
                  showAdminActions={canPerformBulkActions}
                  isNew={false} // No new indicator for non-admins
                />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
              <p className="text-muted-foreground">
                {searchQuery ? 'No reports found for your search.' : 'No active reports assigned to you.'}
              </p>
          </div>
        )}
    </>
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
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Job Report</h1>
         </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Active Reports</CardTitle>
              <CardDescription>Manage your active service reports here.</CardDescription>
            </div>
             {canPerformBulkActions && (
                <div className="flex items-center gap-2 w-full sm:w-auto">
                    {selectedReports.length > 0 ? (
                    <ReportActions 
                        selectedReports={selectedReports}
                        onActionComplete={clearSelection}
                        context="active"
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
            )}
          </div>
           <div className="relative mt-4">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by client, title, engineer..."
              className="pl-8 w-full sm:w-64"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
             renderLoadingSkeleton()
          ) : isAdmin ? (
             <AdminView />
          ) : (
             <NonAdminView />
          )}
        </CardContent>
      </Card>
    </main>
  );
}

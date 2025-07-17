
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { PlusCircle, Home, Trash2, Building, User, Calendar, Briefcase, Pencil, Eye } from 'lucide-react';
import type { Report } from '@/lib/schema';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu"
import { MoreVertical } from "lucide-react"

export default function ReportDataPage() {
  const [reports, setReports] = useLocalStorage<Report[]>('reports', []);
  const [isClient, setIsClient] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleDelete = (reportId: string, reportTitle: string) => {
    if (confirm(`Are you sure you want to delete the report "${reportTitle}"?`)) {
      setReports(reports.filter(r => r.id !== reportId));
      toast({
        title: 'Report Deleted',
        description: `The report "${reportTitle}" has been deleted.`,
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
              {reports.slice().reverse().map((report) => (
                <Card key={report.id} className="flex flex-col">
                  <CardHeader>
                    <CardTitle className="flex justify-between items-start">
                      <Link href={`/report-data/${report.id}`} className="flex-1 hover:underline">{report.title}</Link>
                       <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                             <Button variant="ghost" size="icon" className="w-8 h-8 -mr-2 -mt-2 shrink-0">
                                <MoreVertical className="h-4 w-4" />
                                <span className="sr-only">More actions</span>
                              </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                             <DropdownMenuItem asChild>
                                <Link href={`/report-data/${report.id}`}>
                                  <Eye className="mr-2 h-4 w-4" />
                                  <span>Preview</span>
                                </Link>
                              </DropdownMenuItem>
                             <DropdownMenuItem asChild>
                                <Link href={`/report-data/${report.id}/edit`}>
                                  <Pencil className="mr-2 h-4 w-4" />
                                  <span>Edit</span>
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                             <DropdownMenuItem 
                                onSelect={() => handleDelete(report.id, report.title)}
                                className="text-destructive"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                <span>Delete</span>
                              </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                    </CardTitle>
                    {report.reportNumber && <CardDescription>{report.reportNumber}</CardDescription>}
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
                    {report.engineers && report.engineers.length > 0 && (
                        <div className="flex items-start gap-2">
                            <Briefcase className="h-4 w-4 mt-0.5 text-muted-foreground"/>
                             <div>
                                <p className="font-semibold text-foreground">Assigned Engineers</p>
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
                  <CardFooter>
                    <Button variant="secondary" size="sm" asChild>
                       <Link href={`/report-data/${report.id}`}>View Details</Link>
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

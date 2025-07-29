
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { type Engineer } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, User, Mail, Phone, MapPin, Briefcase, Code, Building, AtSign, Eye, FileText, DollarSign, Calendar } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { formatWhatsAppLink, safeFormatDate, formatCurrency } from '@/lib/utils';
import { useEngineers } from '@/contexts/engineer-context';
import { useAuth } from '@/contexts/auth-context';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useReports } from '@/contexts/report-context';
import { useExpenseReports } from '@/contexts/expense-report-context';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useBranding } from '@/contexts/branding-context';


export default function EngineerPreviewPage() {
  const params = useParams();
  const { engineers, loading: engineersLoading } = useEngineers();
  const { reports, loading: reportsLoading } = useReports();
  const { reports: expenseReports, loading: expenseReportsLoading } = useExpenseReports();
  const { isAdmin } = useAuth();
  const { branding } = useBranding();
  const [engineer, setEngineer] = useState<Engineer | null>(null);

  const engineerId = Array.isArray(params.id) ? params.id[0] : params.id;
  const loading = engineersLoading || reportsLoading || expenseReportsLoading;

  useEffect(() => {
    if (engineerId && !engineersLoading) {
      const foundEngineer = engineers.find(e => e.id === engineerId);
      if (foundEngineer) {
        setEngineer(foundEngineer);
      }
    }
  }, [engineerId, engineers, engineersLoading]);
  
  const engineerJobReports = useMemo(() => {
    if (!engineer) return [];
    // This filter is intentionally loose, matching by name.
    // A more robust solution would involve an engineer ID in the work entry.
    return reports.filter(r => 
      r.works.some(w => 
        w.engineer.firstName === engineer.firstName && 
        w.engineer.lastName === engineer.lastName
      )
    );
  }, [reports, engineer]);

  const engineerExpenseReports = useMemo(() => {
    if (!engineer) return [];
    return expenseReports.filter(r => r.engineerId === engineer.id);
  }, [expenseReports, engineer]);

  if (loading && !engineer) {
    return (
      <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center gap-4 mb-8">
           <Skeleton className="h-10 w-10 rounded-md" />
           <Skeleton className="h-8 w-48" />
        </div>
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-40 w-full" />
            </CardContent>
        </Card>
      </main>
    );
  }

  if (!engineer) {
    return (
      <main className="flex-1 p-6 md:p-8 flex flex-col items-center justify-center text-center">
        <User className="w-16 h-16 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Engineer Not Found</h1>
        <p className="text-muted-foreground mb-4">The engineer you are looking for does not exist or has been deleted.</p>
        <Button asChild>
          <Link href="/engineer-data">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Engineer List
          </Link>
        </Button>
      </main>
    );
  }
  
  const engineerName = `${engineer.firstName} ${engineer.lastName || ''}`;

  return (
    <>
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/engineer-data">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to engineer list</span>
            </Link>
          </Button>
          <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Engineer Preview</h1>
        </div>
        {isAdmin && (
            <div className="flex gap-2">
            <Button asChild>
                <Link href={`/engineer-data/${engineer.id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
                </Link>
            </Button>
            </div>
        )}
      </div>

        <div className="space-y-6">
            <Card id="print-area">
                <CardHeader className="flex-row items-start gap-4">
                    <div className="bg-primary/10 p-3 rounded-md">
                        <User className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1">
                        <CardTitle className="text-2xl">{engineerName}</CardTitle>
                        <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                            {engineer.username && <span className="flex items-center gap-1"><AtSign className="h-4 w-4" /> {engineer.username}@{branding.text || 'solna'}</span>}
                            {engineer.code && <span className="flex items-center gap-1"><Code className="h-4 w-4" /> {engineer.code}</span>}
                        </CardDescription>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="text-sm text-muted-foreground space-y-1">
                        {engineer.companyName && <p className="flex items-center gap-2 text-base text-foreground"><Building className="h-4 w-4 text-muted-foreground" /> {engineer.companyName}</p>}
                        {engineer.specialization && <p className="flex items-center gap-2"><Briefcase className="h-4 w-4" /> {engineer.specialization}</p>}
                        {engineer.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> {engineer.email}</p>}
                        {engineer.phone && 
                            <a href={formatWhatsAppLink(engineer.phone)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline">
                                <Phone className="h-4 w-4" /> {engineer.phone}
                            </a>
                        }
                        {engineer.address && <p className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-1" /> {engineer.address}</p>}
                    </div>
                </CardContent>
            </Card>

            {isAdmin && (
                 <Tabs defaultValue="job_reports">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="job_reports">
                            <FileText className="mr-2 h-4 w-4" />Job Reports ({engineerJobReports.length})
                        </TabsTrigger>
                        <TabsTrigger value="expense_reports">
                            <DollarSign className="mr-2 h-4 w-4" />Expense Reports ({engineerExpenseReports.length})
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="job_reports">
                       <Card>
                        <CardHeader>
                            <CardTitle>Job Reports</CardTitle>
                            <CardDescription>All job reports created by {engineerName}.</CardDescription>
                        </CardHeader>
                        <CardContent>
                           {engineerJobReports.length > 0 ? (
                             <div className="border rounded-md">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Report Title</TableHead>
                                            <TableHead>Client</TableHead>
                                            <TableHead>Date</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {engineerJobReports.map(report => (
                                            <TableRow key={report.id}>
                                                <TableCell className="font-medium">{report.title}</TableCell>
                                                <TableCell>{report.clientName}</TableCell>
                                                <TableCell>{safeFormatDate(report.date)}</TableCell>
                                                <TableCell className="text-right">
                                                    <Button asChild variant="outline" size="sm">
                                                        <Link href={`/report-data/${report.id}?fromEngineer=${engineerId}`}>
                                                            <Eye className="mr-2 h-4 w-4" /> View
                                                        </Link>
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                             </div>
                           ) : (
                             <p className="text-sm text-muted-foreground text-center py-8">No job reports found for this engineer.</p>
                           )}
                        </CardContent>
                       </Card>
                    </TabsContent>
                    <TabsContent value="expense_reports">
                       <Card>
                        <CardHeader>
                            <CardTitle>Expense Reports</CardTitle>
                            <CardDescription>All expense reports created by {engineerName}.</CardDescription>
                        </CardHeader>
                         <CardContent>
                           {engineerExpenseReports.length > 0 ? (
                             <div className="border rounded-md">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Report Title</TableHead>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Balance</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {engineerExpenseReports.map(report => {
                                            const balance = report.transactions.reduce((acc, tx) => acc + (tx.type === 'credit' ? tx.amount : -tx.amount), 0);
                                            const currency = report.transactions[0]?.currency || 'IDR';
                                            return (
                                            <TableRow key={report.id}>
                                                <TableCell className="font-medium">{report.title}</TableCell>
                                                <TableCell>{safeFormatDate(report.createdAt)}</TableCell>
                                                <TableCell>
                                                     <Badge variant={balance >= 0 ? 'secondary' : 'destructive'}>
                                                        {formatCurrency(balance, currency)}
                                                     </Badge>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Button asChild variant="outline" size="sm">
                                                        <Link href={`/expense-report/${report.id}?fromEngineer=${engineerId}`}>
                                                            <Eye className="mr-2 h-4 w-4" /> View
                                                        </Link>
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        )})}
                                    </TableBody>
                                </Table>
                             </div>
                           ) : (
                             <p className="text-sm text-muted-foreground text-center py-8">No expense reports found for this engineer.</p>
                           )}
                        </CardContent>
                       </Card>
                    </TabsContent>
                </Tabs>
            )}
        </div>
    </main>
    </>
  );
}

    

    
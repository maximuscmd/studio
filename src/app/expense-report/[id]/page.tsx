
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import type { ExpenseReport, Transaction } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, Building, User, Calendar, DollarSign, TrendingUp, TrendingDown, Briefcase } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { useExpenseReports } from '@/contexts/expense-report-context';
import { useClients } from '@/contexts/client-context';
import { useEngineers } from '@/contexts/engineer-context';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { getCategoryName } from '@/lib/categories';
import { formatCurrency, safeFormatDate } from '@/lib/utils';


export default function ExpenseReportPreviewPage() {
  const params = useParams();
  const { reports: expenseReports, loading: expenseLoading } = useExpenseReports();
  const { clients, loading: clientsLoading } = useClients();
  const { engineers, loading: engineersLoading } = useEngineers();

  const [report, setReport] = useState<ExpenseReport | null>(null);
  
  const reportId = Array.isArray(params.id) ? params.id[0] : params.id;
  const loading = expenseLoading || clientsLoading || engineersLoading;

  useEffect(() => {
    if (!loading) {
      const foundReport = expenseReports.find(r => r.id === reportId);
      if (foundReport) {
        setReport(foundReport);
      }
    }
  }, [reportId, expenseReports, loading]);

  const client = report?.clientId ? clients.find(c => c.id === report.clientId) : null;
  const engineer = report?.engineerId ? engineers.find(e => e.id === report.engineerId) : null;

  const totalIncome = report?.transactions.reduce((acc, tx) => tx.type === 'income' ? acc + tx.amount : acc, 0) || 0;
  const totalExpense = report?.transactions.reduce((acc, tx) => tx.type === 'expense' ? acc + tx.amount : acc, 0) || 0;
  const balance = totalIncome - totalExpense;
  const currency = report?.transactions?.[0]?.currency || 'IDR';

  if (loading) {
    return (
      <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center gap-4 mb-8">
           <Skeleton className="h-10 w-10 rounded-md" />
           <Skeleton className="h-8 w-64" />
        </div>
        <Card>
            <CardHeader><Skeleton className="h-8 w-3/4" /></CardHeader>
            <CardContent><Skeleton className="h-64 w-full" /></CardContent>
        </Card>
      </main>
    );
  }

  if (!report) {
    return (
      <main className="flex-1 p-6 md:p-8 flex flex-col items-center justify-center text-center">
        <DollarSign className="w-16 h-16 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Report Not Found</h1>
        <p className="text-muted-foreground mb-4">The expense report you are looking for does not exist.</p>
        <Button asChild>
          <Link href="/expense-report">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Report List
          </Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/expense-report">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to list</span>
            </Link>
          </Button>
          <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Expense Report Details</h1>
        </div>
        <div className="flex gap-2">
          <Button asChild>
            <Link href={`/expense-report/${report.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{report.title}</CardTitle>
          <CardDescription>Report ID: {report.reportId}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
             <div className="space-y-2">
                <h3 className="font-semibold text-foreground">Associated Parties</h3>
                {client && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <Building className="h-4 w-4" /> Client: <span className="text-foreground">{client.name}</span>
                    </div>
                )}
                {engineer && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <User className="h-4 w-4" /> Engineer: <span className="text-foreground">{engineer.firstName} {engineer.lastName || ''}</span>
                    </div>
                )}
             </div>
             <div className="space-y-2">
                <h3 className="font-semibold text-foreground">Report Dates</h3>
                <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-4 w-4" /> Created: <span className="text-foreground">{safeFormatDate(report.createdAt)}</span>
                </div>
                 <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-4 w-4" /> Last Updated: <span className="text-foreground">{safeFormatDate(report.updatedAt)}</span>
                </div>
             </div>
          </div>

          {report.engineerSignature && (
            <div>
              <h3 className="font-semibold text-foreground mb-2">Engineer Signature</h3>
              <div className="flex flex-col items-center text-center text-sm p-4 border rounded-md max-w-xs mx-auto">
                  <div className="relative w-48 h-24 mx-auto flex items-center justify-center p-2">
                      <Image src={report.engineerSignature} alt="Engineer Signature" fill style={{objectFit: 'contain'}} />
                  </div>
                  {engineer && (
                      <div className="pt-2 text-center mt-2">
                          <p className="font-medium leading-none text-foreground">{engineer.firstName} {engineer.lastName || ''}</p>
                      </div>
                  )}
              </div>
            </div>
          )}
          
          <Separator />

          <div>
            <h3 className="text-lg font-semibold text-foreground mb-4">Transactions</h3>
            <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Description</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {report.transactions.map((tx, index) => (
                            <TableRow key={index}>
                                <TableCell className="font-medium">{tx.title}</TableCell>
                                <TableCell>{safeFormatDate(tx.date)}</TableCell>
                                <TableCell>{getCategoryName(tx.categoryId)}</TableCell>
                                <TableCell>
                                    <Badge variant={tx.type === 'income' ? 'secondary' : 'destructive'} className="capitalize">
                                       {tx.type}
                                    </Badge>
                                </TableCell>
                                <TableCell className={`text-right ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                                    {formatCurrency(tx.amount, tx.currency)}
                                </TableCell>
                            </TableRow>
                        ))}
                         {report.transactions.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center h-24 text-muted-foreground">
                                No transactions found for this report.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                    <TableFooter>
                        <TableRow>
                            <TableCell colSpan={4}>Saldo</TableCell>
                            <TableCell className="text-right text-green-600">{formatCurrency(totalIncome, currency)}</TableCell>
                        </TableRow>
                         <TableRow>
                            <TableCell colSpan={4}>Total Expense</TableCell>
                            <TableCell className="text-right text-red-600">{formatCurrency(totalExpense, currency)}</TableCell>
                        </TableRow>
                        <TableRow className="font-bold">
                            <TableCell colSpan={4}>Balance</TableCell>
                            <TableCell className="text-right">{formatCurrency(balance, currency)}</TableCell>
                        </TableRow>
                    </TableFooter>
                </Table>
            </div>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

    
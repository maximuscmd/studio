
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import type { ExpenseReport, Transaction } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, Building, User, Calendar, DollarSign, TrendingUp, TrendingDown, Briefcase } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { useExpenseReports } from '@/contexts/expense-report-context';
import { useClients } from '@/contexts/client-context';
import { useEngineers } from '@/contexts/engineer-context';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';

const categories = [
  { id: 'cat-01', name: 'Transport' },
  { id: 'cat-02', name: 'Meal' },
  { id: 'cat-03', name: 'Accommodation' },
  { id: 'cat-04', name: 'Entertainment' },
  { id: 'cat-05', name: 'Raw Material' },
  { id: 'cat-06', name: 'Salary' },
  { id: 'cat-07', name: 'Operational' },
  { id: 'cat-08', name: 'Other' },
];

const getCategoryName = (id: string) => categories.find(c => c.id === id)?.name || 'N/A';
const safeFormatDate = (date: any) => {
    try {
        const d = date instanceof Date ? date : new Date(date);
        if (isNaN(d.getTime())) return 'Invalid date';
        return format(d, 'PPP');
    } catch {
        return 'No date';
    }
}
const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
};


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
  const balance = totalExpense - totalIncome;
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
                    </TableBody>
                    <TableFooter>
                        <TableRow>
                            <TableCell colSpan={4}>Total Income</TableCell>
                            <TableCell className="text-right text-green-600 font-medium">{formatCurrency(totalIncome, currency)}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell colSpan={4}>Total Expense</TableCell>
                            <TableCell className="text-right text-red-600 font-medium">{formatCurrency(totalExpense, currency)}</TableCell>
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

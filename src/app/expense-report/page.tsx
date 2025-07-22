
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Home, PlusCircle, Eye, Pencil, Trash2, Loader2, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useExpenseReports } from '@/contexts/expense-report-context';
import type { ExpenseReport } from '@/lib/schema';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


const ExpenseReportCard = ({ report, onDelete }: { report: ExpenseReport, onDelete: (id: string) => void }) => {
    const { toast } = useToast();
    const [isDeleting, setIsDeleting] = useState(false);
    const [formattedDate, setFormattedDate] = useState('');

    useEffect(() => {
        setFormattedDate(new Date(report.createdAt).toLocaleDateString());
    }, [report.createdAt]);
    
    const totalCredit = report.transactions.reduce((acc, tx) => (tx.type === 'credit' ? acc + tx.amount : acc), 0);
    const totalDebit = report.transactions.reduce((acc, tx) => (tx.type === 'debit' ? acc + tx.amount : acc), 0);
    const balance = totalCredit - totalDebit;
    const currency = report.transactions.length > 0 ? report.transactions[0].currency : 'IDR';

    const handleDelete = () => {
        if (window.confirm(`Are you sure you want to delete "${report.title}"?`)) {
            setIsDeleting(true);
            onDelete(report.id);
            toast({
                title: "Report Deleted",
                description: `"${report.title}" has been successfully deleted.`,
            });
            setIsDeleting(false);
        }
    };

    return (
        <Card className="flex flex-col hover:shadow-lg transition-shadow">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>{report.title}</CardTitle>
                        <CardDescription>Report ID: {report.reportId}</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="flex-grow space-y-4">
                 <div className="space-y-2 text-sm">
                     <div className="flex justify-between items-center">
                        <span className="flex items-center gap-2 text-muted-foreground"><TrendingUp className="h-4 w-4 text-green-500" /> Total Credit</span>
                        <span className="font-medium text-green-600">{formatCurrency(totalCredit, currency)}</span>
                    </div>
                     <div className="flex justify-between items-center">
                        <span className="flex items-center gap-2 text-muted-foreground"><TrendingDown className="h-4 w-4 text-red-500" /> Total Debit</span>
                        <span className="font-medium text-red-600">{formatCurrency(totalDebit, currency)}</span>
                    </div>
                     <div className="flex justify-between items-center pt-2 border-t">
                        <span className="flex items-center gap-2 font-semibold"><DollarSign className="h-4 w-4 text-muted-foreground" /> Balance</span>
                        <Badge variant={balance >= 0 ? 'secondary' : 'destructive'} className="text-base font-bold">
                            {formatCurrency(balance, currency)}
                        </Badge>
                    </div>
                </div>
                <p className="text-xs text-muted-foreground pt-2">
                    Created on: {formattedDate || '...'}
                </p>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
                <Button variant="outline" size="sm" asChild>
                    <Link href={`/expense-report/${report.id}`}>
                      <Eye className="h-4 w-4 md:mr-2" />
                      <span className="hidden md:inline">Preview</span>
                    </Link>
                </Button>
                <Button variant="secondary" size="sm" asChild>
                    <Link href={`/expense-report/${report.id}/edit`}>
                      <Pencil className="h-4 w-4 md:mr-2" />
                      <span className="hidden md:inline">Edit</span>
                    </Link>
                </Button>
                <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isDeleting}>
                    {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 md:mr-2" />}
                    <span className="hidden md:inline">Delete</span>
                </Button>
            </CardFooter>
        </Card>
    );
};

export default function ExpenseReportPage() {
    const { reports, deleteReport, loading, clearAllReports } = useExpenseReports();
    const { toast } = useToast();
    const [isClearing, setIsClearing] = useState(false);

    const handleClearAll = async () => {
        setIsClearing(true);
        try {
            await clearAllReports();
            toast({
                title: "All Reports Cleared",
                description: "All expense report data has been removed.",
            });
        } catch (error) {
             toast({
                title: "Error",
                description: "Failed to clear all expense reports.",
                variant: 'destructive'
            });
        } finally {
            setIsClearing(false);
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
              <Skeleton className="h-8 w-1/3" />
              <Skeleton className="h-4 w-full" />
            </CardContent>
            <CardFooter>
                <div className="flex justify-end gap-2 w-full">
                    <Skeleton className="h-9 w-24" />
                    <Skeleton className="h-9 w-20" />
                    <Skeleton className="h-9 w-24" />
                </div>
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
                    <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Expense Report</h1>
                </div>
                <div className="flex items-center gap-2">
                     <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" disabled={reports.length === 0}>
                                <Trash2 className="mr-2 h-4 w-4" /> Clear All
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete all expense reports from your local storage.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={handleClearAll} disabled={isClearing}>
                                {isClearing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Continue
                            </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                    <Button asChild>
                        <Link href="/expense-report/new">
                            <PlusCircle className="mr-2 h-4 w-4" />
                            New Report
                        </Link>
                    </Button>
                 </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Job Expense Overview</CardTitle>
                    <CardDescription>Summary of expenses categorized by job or project.</CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        renderLoadingSkeleton()
                    ) : reports.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {reports.map(report => (
                                <ExpenseReportCard key={report.id} report={report} onDelete={deleteReport} />
                            ))}
                        </div>
                    ) : (
                         <div className="text-center py-12">
                            <p className="text-muted-foreground">No expense reports found. Click "New Report" to get started.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}

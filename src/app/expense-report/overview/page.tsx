
'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { ArrowLeft, PlusCircle, Eye, Pencil, Trash2, Loader2, TrendingUp, TrendingDown, DollarSign, Archive } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useExpenseReports } from '@/contexts/expense-report-context';
import type { ExpenseReport } from '@/lib/schema';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ExpenseReportActions } from '@/components/expense-report-actions';
import { useAuth } from '@/contexts/auth-context';


const ExpenseReportCard = ({ report, isSelected, onSelectionChange }: { report: ExpenseReport, isSelected: boolean, onSelectionChange: (id: string, checked: boolean) => void }) => {
    const [formattedDate, setFormattedDate] = useState('');

    useEffect(() => {
        setFormattedDate(new Date(report.createdAt).toLocaleDateString());
    }, [report.createdAt]);
    
    const totalCredit = report.transactions.reduce((acc, tx) => (tx.type === 'credit' ? acc + tx.amount : acc), 0);
    const totalDebit = report.transactions.reduce((acc, tx) => (tx.type === 'debit' ? acc + tx.amount : acc), 0);
    const balance = totalCredit - totalDebit;
    const currency = report.transactions.length > 0 ? report.transactions[0].currency : 'IDR';

    return (
        <Card className={`flex flex-col hover:shadow-lg transition-shadow relative ${isSelected ? 'ring-2 ring-primary' : ''}`}>
             <div className="absolute top-3 left-3 z-10">
                <Checkbox
                    checked={isSelected}
                    onCheckedChange={(checked) => onSelectionChange(report.id, !!checked)}
                    aria-label={`Select report ${report.title}`}
                    className="bg-background"
                />
            </div>
            <CardHeader className="pt-8">
                <div className="flex justify-between items-start">
                    <Link href={`/expense-report/${report.id}`} className="hover:underline">
                      <CardTitle>{report.title}</CardTitle>
                    </Link>
                </div>
                 <CardDescription>Report ID: {report.reportId}</CardDescription>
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
            </CardFooter>
        </Card>
    );
};

export default function ExpenseReportOverviewPage() {
    const { reports, loading } = useExpenseReports();
    const { authenticatedTechnician } = useAuth();
    const [selectedReports, setSelectedReports] = useState<ExpenseReport[]>([]);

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

    const filteredReports = useMemo(() => {
        if (loading) return [];
        if (authenticatedTechnician) {
            return reports.filter(r => r.ownerId === authenticatedTechnician.id);
        }
        return reports;
    }, [reports, authenticatedTechnician, loading]);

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
                </div>
            </CardFooter>
          </Card>
        ))}
      </div>
    );
    
    const activeReports = filteredReports.filter(r => !r.isArchived);
    const selectedReportIds = new Set(selectedReports.map(r => r.id));

    return (
        <main className="flex-1 p-6 md:p-8">
            <div className="flex items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                    <Link href="/expense-report" passHref>
                        <Button variant="outline" size="icon">
                            <ArrowLeft className="h-4 w-4" />
                            <span className="sr-only">Back to Expense Report</span>
                        </Button>
                    </Link>
                    <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Job Expense Overview</h1>
                </div>
            </div>
            
             <Card>
                <CardHeader>
                   <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Job Expense Overview</CardTitle>
                            <CardDescription>Summary of expenses categorized by job or project.</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                            {selectedReports.length > 0 ? (
                                <ExpenseReportActions 
                                    selectedReports={selectedReports}
                                    onActionComplete={clearSelection}
                                />
                            ) : (
                                <>
                                    <Button asChild>
                                        <Link href="/expense-report/archive">
                                            <Archive className="mr-2 h-4 w-4" />
                                            Archive
                                        </Link>
                                    </Button>
                                    <Button asChild>
                                        <Link href="/expense-report/new">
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
                    ) : activeReports.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {activeReports.map(report => (
                                <ExpenseReportCard 
                                    key={report.id} 
                                    report={report} 
                                    isSelected={selectedReportIds.has(report.id)}
                                    onSelectionChange={handleSelectionChange}
                                />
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

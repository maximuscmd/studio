
'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { PlusCircle, Eye, Pencil, Trash2, Loader2, TrendingUp, TrendingDown, DollarSign, Archive, Home, Search, User } from 'lucide-react';
import { useExpenseReports } from '@/contexts/expense-report-context';
import type { ExpenseReport } from '@/lib/schema';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ExpenseReportActions } from '@/components/expense-report-actions';
import { useAuth } from '@/contexts/auth-context';
import { useEngineers } from '@/contexts/engineer-context';
import { Input } from '@/components/ui/input';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

const LAST_VIEW_KEY = 'expense_report_overview_last_view';

const ExpenseReportCard = ({ report, isSelected, onSelectionChange, showAdminActions, isNew }: { report: ExpenseReport, isSelected: boolean, onSelectionChange: (id: string, checked: boolean) => void, showAdminActions: boolean, isNew: boolean }) => {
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
            {showAdminActions && (
                <div className="absolute top-3 left-3 z-10">
                    <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) => onSelectionChange(report.id, !!checked)}
                        aria-label={`Select report ${report.title}`}
                        className="bg-background"
                    />
                </div>
            )}
            <CardHeader className={showAdminActions ? "pt-8" : "pt-6"}>
                <div className="flex justify-between items-start">
                    <Link href={`/expense-report/${report.id}`} className="hover:underline focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-lg p-1 -m-1">
                       <CardTitle className="flex items-center gap-2">
                            {isNew && <div className="h-2 w-2 rounded-full bg-primary" title="New update"></div>}
                            {report.title}
                        </CardTitle>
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
                 {showAdminActions && (
                    <Button variant="secondary" size="sm" asChild>
                        <Link href={`/expense-report/${report.id}/edit`}>
                        <Pencil className="h-4 w-4 md:mr-2" />
                        <span className="hidden md:inline">Edit</span>
                        </Link>
                    </Button>
                 )}
            </CardFooter>
        </Card>
    );
};

export default function ExpenseReportOverviewPage() {
    const { reports, loading: reportsLoading } = useExpenseReports();
    const { engineers, loading: engineersLoading } = useEngineers();
    const { isAdmin, authenticatedTechnician } = useAuth();
    const [selectedReports, setSelectedReports] = useState<ExpenseReport[]>([]);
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

        if (authenticatedTechnician && !isAdmin) {
            activeReports = activeReports.filter(report => report.ownerId === authenticatedTechnician.id);
        }

        if (searchQuery) {
            const lowercasedQuery = searchQuery.toLowerCase();
            activeReports = activeReports.filter(report => 
                report.title?.toLowerCase().includes(lowercasedQuery) ||
                engineers.find(e => e.id === report.ownerId)?.firstName.toLowerCase().includes(lowercasedQuery)
            );
        }
        return activeReports;
    }, [reports, searchQuery, authenticatedTechnician, isAdmin, engineers]);

    const reportsByEngineer = useMemo(() => {
        if (!isAdmin) return {};
        
        return filteredAndSearchedReports.reduce((acc, report) => {
            const ownerId = report.ownerId || 'unassigned';
            if (!acc[ownerId]) {
                acc[ownerId] = [];
            }
            acc[ownerId].push(report);
            return acc;
        }, {} as Record<string, ExpenseReport[]>);
    }, [filteredAndSearchedReports, isAdmin]);

    const renderLoadingSkeleton = () => (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(3)].map((_, i) => (
          <Card key={i}>
            <CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader>
            <CardContent className="space-y-2"><Skeleton className="h-16 w-full" /></CardContent>
            <CardFooter><div className="flex justify-end gap-2 w-full"><Skeleton className="h-9 w-24" /></div></CardFooter>
          </Card>
        ))}
      </div>
    );
    
    const selectedReportIds = new Set(selectedReports.map(r => r.id));
    const canPerformBulkActions = isAdmin || !!authenticatedTechnician;

    const getEngineerName = (engineerId: string) => {
        if (engineerId === 'unassigned') return 'Unassigned Reports';
        const engineer = engineers.find(e => e.id === engineerId);
        return engineer ? `${engineer.firstName} ${engineer.lastName || ''}` : `Unknown Engineer`;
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
                                    <Badge variant="secondary">{engineerReports.length} report(s)</Badge>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="p-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                    {engineerReports.map(report => (
                                        <ExpenseReportCard 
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
                );
            }) : (
                <div className="text-center py-12 text-muted-foreground">No active reports.</div>
            )}
        </Accordion>
    );

    const NonAdminView = () => (
        <>
            {filteredAndSearchedReports.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredAndSearchedReports.map(report => (
                        <ExpenseReportCard 
                            key={report.id} 
                            report={report} 
                            isSelected={selectedReportIds.has(report.id)}
                            onSelectionChange={handleSelectionChange}
                            showAdminActions={canPerformBulkActions}
                            isNew={false}
                        />
                    ))}
                </div>
            ) : (
                <div className="text-center py-12 text-muted-foreground">No active expense reports assigned to you.</div>
            )}
        </>
    );

    return (
        <main className="flex-1 p-6 md:p-8">
            <div className="flex items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                    <Link href="/expense-report" passHref>
                        <Button variant="outline" size="icon">
                            <Home className="h-4 w-4" />
                            <span className="sr-only">Home</span>
                        </Button>
                    </Link>
                    <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Expense Report</h1>
                </div>
            </div>
            
             <Card>
                <CardHeader>
                   <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                            <CardTitle>Active Reports</CardTitle>
                            <CardDescription>Summary of expenses categorized by job or project.</CardDescription>
                        </div>
                        {canPerformBulkActions && (
                            <div className="flex items-center gap-2 w-full sm:w-auto">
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
                        )}
                    </div>
                     <div className="relative mt-4">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="text"
                            placeholder="Search by title or engineer..."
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

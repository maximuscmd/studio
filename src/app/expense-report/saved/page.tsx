
'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, Download, FileText, FolderOpen } from 'lucide-react';
import { useExpenseReports } from '@/contexts/expense-report-context';
import { Skeleton } from '@/components/ui/skeleton';
import { safeFormatDate } from '@/lib/utils';
import type { ExpenseReport, SavedPdf } from '@/lib/schema';

type SavedPdfWithReportInfo = SavedPdf & {
    reportTitle: string;
    reportId: string;
};

export default function SavedReportsPage() {
    const { reports, loading } = useExpenseReports();

    const allSavedPdfs = useMemo(() => {
        if (loading) return [];
        const pdfs: SavedPdfWithReportInfo[] = [];
        reports.forEach(report => {
            if (report.savedPdfs && report.savedPdfs.length > 0) {
                report.savedPdfs.forEach(pdf => {
                    pdfs.push({
                        ...pdf,
                        reportTitle: report.title,
                        reportId: report.id
                    });
                });
            }
        });
        return pdfs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, [reports, loading]);

    const renderLoadingSkeleton = () => (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>File Name</TableHead>
                    <TableHead>Parent Report</TableHead>
                    <TableHead>Date Saved</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {[...Array(5)].map((_, i) => (
                    <TableRow key={i}>
                        <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );

    return (
        <main className="flex-1 p-6 md:p-8">
            <div className="flex items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" asChild>
                        <Link href="/expense-report">
                            <ArrowLeft className="h-4 w-4" />
                            <span className="sr-only">Back</span>
                        </Link>
                    </Button>
                    <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Saved Reports</h1>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Archived PDF Reports</CardTitle>
                    <CardDescription>Here is a list of all PDF reports you have saved to the application.</CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        renderLoadingSkeleton()
                    ) : allSavedPdfs.length === 0 ? (
                        <div className="text-center py-12">
                            <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
                            <h3 className="mt-4 text-lg font-medium">No Saved Reports Found</h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                                You can save a report by using the "Save to Report" option on a report's detail page.
                            </p>
                        </div>
                    ) : (
                        <div className="border rounded-lg">
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>File Name</TableHead>
                                        <TableHead>Parent Report</TableHead>
                                        <TableHead>Date Saved</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {allSavedPdfs.map(pdf => (
                                        <TableRow key={pdf.id}>
                                            <TableCell className="font-medium">{pdf.name}</TableCell>
                                            <TableCell>
                                                <Link href={`/expense-report/${pdf.reportId}`} className="hover:underline flex items-center gap-1">
                                                    <FolderOpen className="h-4 w-4 text-muted-foreground" />
                                                    {pdf.reportTitle}
                                                </Link>
                                            </TableCell>
                                            <TableCell>{safeFormatDate(pdf.createdAt)}</TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="outline" size="sm" asChild>
                                                    <a href={pdf.dataUrl} download={pdf.name}>
                                                        <Download className="mr-2 h-4 w-4" />
                                                        Download
                                                    </a>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}

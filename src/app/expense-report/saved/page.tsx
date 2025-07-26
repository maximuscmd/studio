
'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, Download, FileText, FolderOpen, Loader2, Trash2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { safeFormatDate } from '@/lib/utils';
import { usePdfArchive } from '@/contexts/pdf-archive-context';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import type { ArchivedPdf } from '@/lib/schema';

export default function SavedReportsPage() {
    const { pdfs, loading, deletePdfs } = usePdfArchive();
    const { toast } = useToast();
    const [selectedPdfs, setSelectedPdfs] = useState<ArchivedPdf[]>([]);
    const [isDeleting, setIsDeleting] = useState(false);

    const allSavedPdfs = useMemo(() => {
        if (loading) return [];
        return pdfs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, [pdfs, loading]);

    const handleSelectionChange = (pdf: ArchivedPdf, checked: boolean) => {
        setSelectedPdfs(prev => {
            if (checked) {
                return [...prev, pdf];
            } else {
                return prev.filter(p => p.id !== pdf.id);
            }
        });
    };

    const handleDeleteSelected = async () => {
        if (selectedPdfs.length === 0) return;
        if (confirm(`Are you sure you want to delete ${selectedPdfs.length} selected PDF(s)? This action is permanent.`)) {
            setIsDeleting(true);
            try {
                await deletePdfs(selectedPdfs.map(p => p.id));
                toast({ title: 'PDFs Deleted', description: `${selectedPdfs.length} PDF(s) have been deleted.` });
                setSelectedPdfs([]);
            } catch (error) {
                toast({ title: 'Error', description: 'Failed to delete selected PDFs.', variant: 'destructive' });
            } finally {
                setIsDeleting(false);
            }
        }
    };
    
    const selectedPdfIds = new Set(selectedPdfs.map(p => p.id));

    const renderLoadingSkeleton = () => (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead className="w-[50px]"><Checkbox disabled /></TableHead>
                    <TableHead>File Name</TableHead>
                    <TableHead>Parent Report</TableHead>
                    <TableHead>Date Saved</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {[...Array(5)].map((_, i) => (
                    <TableRow key={i}>
                        <TableCell><Checkbox disabled /></TableCell>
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
                     <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Archived PDF Reports</CardTitle>
                            <CardDescription>Here is a list of all PDF reports you have saved to the application.</CardDescription>
                        </div>
                         {selectedPdfs.length > 0 && (
                            <Button variant="destructive" onClick={handleDeleteSelected} disabled={isDeleting}>
                                {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                                Delete ({selectedPdfs.length})
                            </Button>
                         )}
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        renderLoadingSkeleton()
                    ) : allSavedPdfs.length === 0 ? (
                        <div className="text-center py-12">
                            <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
                            <h3 className="mt-4 text-lg font-medium">No Saved Reports Found</h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                                You can save a report by using the "Save to Archive" option on a report's detail page.
                            </p>
                        </div>
                    ) : (
                        <div className="border rounded-lg">
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[50px]"></TableHead>
                                        <TableHead>File Name</TableHead>
                                        <TableHead>Source Report</TableHead>
                                        <TableHead>Date Saved</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {allSavedPdfs.map(pdf => (
                                        <TableRow key={pdf.id} data-state={selectedPdfIds.has(pdf.id) && "selected"}>
                                            <TableCell>
                                                <Checkbox
                                                    checked={selectedPdfIds.has(pdf.id)}
                                                    onCheckedChange={(checked) => handleSelectionChange(pdf, !!checked)}
                                                    aria-label={`Select PDF ${pdf.name}`}
                                                />
                                            </TableCell>
                                            <TableCell className="font-medium">{pdf.name}</TableCell>
                                            <TableCell>
                                                <Link href={`/expense-report/${pdf.sourceReport.id}`} className="hover:underline flex items-center gap-1">
                                                    <FolderOpen className="h-4 w-4 text-muted-foreground" />
                                                    {pdf.sourceReport.title}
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

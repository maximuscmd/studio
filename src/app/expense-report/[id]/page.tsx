
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { type ExpenseReport, type Transaction } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, Building, User, Calendar, Save, Loader2, FileArchive, Download, FileText } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { useExpenseReports } from '@/contexts/expense-report-context';
import { useClients } from '@/contexts/client-context';
import { useEngineers } from '@/contexts/engineer-context';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { getCategoryName } from '@/lib/categories';
import { formatCurrency, safeFormatDate } from '@/lib/utils';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useToast } from '@/hooks/use-toast';
import { useBranding } from '@/contexts/branding-context';
import { format } from 'date-fns';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { MoveToFolderDialog } from '@/components/move-to-folder-dialog';
import { usePdfArchive } from '@/contexts/pdf-archive-context';

export default function ExpenseReportPreviewPage() {
  const params = useParams();
  const { reports: expenseReports, loading: expenseLoading, updateReport: updateExpenseReport } = useExpenseReports();
  const { addPdf, updatePdf } = usePdfArchive();
  const { clients, loading: clientsLoading } = useClients();
  const { engineers, loading: engineersLoading } = useEngineers();

  const [report, setReport] = useState<ExpenseReport | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const { branding, loading: brandingLoading, logo } = useBranding();
  
  const pdfContainerRef = useRef<HTMLDivElement>(null);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [isMoveDialogOpen, setIsMoveDialogOpen] = useState(false);
  const [pdfToMove, setPdfToMove] = useState<string | null>(null);
  
  const reportId = Array.isArray(params.id) ? params.id[0] : params.id;
  const loading = expenseLoading || clientsLoading || engineersLoading || brandingLoading;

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

  const totalCredit = report?.transactions.reduce((acc, tx) => tx.type === 'credit' ? acc + tx.amount : acc, 0) || 0;
  const totalDebit = report?.transactions.reduce((acc, tx) => tx.type === 'debit' ? acc + tx.amount : acc, 0) || 0;
  const balance = totalCredit - totalDebit;
  const currency = report?.transactions?.[0]?.currency || 'IDR';

  const groupedTransactions = report?.transactions.reduce((acc, tx) => {
    const dateKey = safeFormatDate(tx.date, 'yyyy-MM-dd');
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(tx);
    return acc;
  }, {} as Record<string, Transaction[]>);

  const generatePdfData = async (): Promise<{ pdf: jsPDF; fileName: string } | null> => {
    const container = pdfContainerRef.current;
    if (!report || !container) {
      toast({ title: 'Error', description: 'Report data or PDF container not available.', variant: 'destructive' });
      return null;
    }
  
    const images = Array.from(container.querySelectorAll('img'));
    const imagePromises = images.map(img => {
      if (img.complete) return Promise.resolve();
      return new Promise(resolve => {
        img.onload = resolve;
        img.onerror = resolve; 
      });
    });
  
    await Promise.all([...imagePromises, document.fonts.ready]);
    await new Promise(resolve => setTimeout(resolve, 500)); 
  
    const pdf = new jsPDF('p', 'a4');
    const A4_WIDTH_MM = 210;
    const A4_HEIGHT_MM = 297;
    const MARGIN_MM = 15;
    const CONTENT_WIDTH_MM = A4_WIDTH_MM - MARGIN_MM * 2;
    const pageContentHeight = A4_HEIGHT_MM - MARGIN_MM * 2;
    let currentY = MARGIN_MM;
    let pageNumber = 1;
  
    const addElementToPdf = async (element: HTMLElement) => {
        const canvas = await html2canvas(element, { scale: 3, useCORS: true, backgroundColor: '#ffffff', logging: false });
        const imgData = canvas.toDataURL('image/png', 1.0);
        const imgProps = pdf.getImageProperties(imgData);
        const scaledHeight = (imgProps.height * CONTENT_WIDTH_MM) / imgProps.width;

        if (currentY > MARGIN_MM && currentY + scaledHeight > pageContentHeight + MARGIN_MM) {
            pdf.addPage();
            pageNumber++;
            currentY = MARGIN_MM;
        }

        pdf.addImage(imgData, 'PNG', MARGIN_MM, currentY, CONTENT_WIDTH_MM, scaledHeight, undefined, 'FAST');
        return scaledHeight;
    };
  
    const addPageIfNeeded = async (elementHeight: number, isTablePart: boolean = false) => {
      if (currentY + elementHeight > pageContentHeight + MARGIN_MM) {
        pdf.addPage();
        pageNumber++;
        currentY = MARGIN_MM;
        if (isTablePart) {
            const tableHeaderElement = container.querySelector<HTMLElement>('[data-pdf-table-header]');
            if (tableHeaderElement) {
              const headerHeight = await addElementToPdf(tableHeaderElement);
              currentY += headerHeight;
            }
        }
      }
    };

    // Render static blocks first
    const headerBlock = container.querySelector<HTMLElement>('[data-pdf-render-item="header"]');
    if (headerBlock) currentY += await addElementToPdf(headerBlock);

    const detailsBlock = container.querySelector<HTMLElement>('[data-pdf-render-item="details"]');
    if (detailsBlock) currentY += await addElementToPdf(detailsBlock);
    
    // Render transactions title
    const txTitleBlock = container.querySelector<HTMLElement>('[data-pdf-render-item="transactions-title"]');
    if (txTitleBlock) currentY += await addElementToPdf(txTitleBlock);
    
    // Render table header
    const tableHeaderElement = container.querySelector<HTMLElement>('[data-pdf-table-header]');
    if (tableHeaderElement) currentY += await addElementToPdf(tableHeaderElement);

    // Render transactions row by row
    const transactionRows = Array.from(container.querySelectorAll<HTMLElement>('[data-pdf-tx-row]'));
    for (const rowElement of transactionRows) {
        const canvas = await html2canvas(rowElement, { scale: 3, useCORS: true, backgroundColor: '#ffffff' });
        const imgData = canvas.toDataURL('image/png');
        const imgProps = pdf.getImageProperties(imgData);
        const scaledHeight = (imgProps.height * CONTENT_WIDTH_MM) / imgProps.width;
        
        await addPageIfNeeded(scaledHeight, true);
        pdf.addImage(imgData, 'PNG', MARGIN_MM, currentY, CONTENT_WIDTH_MM, scaledHeight, undefined, 'FAST');
        currentY += scaledHeight;
    }
    
    // Render summary/footer
    const summaryBlock = container.querySelector<HTMLElement>('[data-pdf-render-item="summary"]');
    if (summaryBlock) {
        const canvas = await html2canvas(summaryBlock, { scale: 3, useCORS: true, backgroundColor: '#ffffff' });
        const imgData = canvas.toDataURL('image/png');
        const imgProps = pdf.getImageProperties(imgData);
        const scaledHeight = (imgProps.height * CONTENT_WIDTH_MM) / imgProps.width;
        
        await addPageIfNeeded(scaledHeight, true);
        pdf.addImage(imgData, 'PNG', MARGIN_MM, currentY, CONTENT_WIDTH_MM, scaledHeight, undefined, 'FAST');
        currentY += scaledHeight;
    }

    const authBlock = container.querySelector<HTMLElement>('[data-pdf-render-item="authorization"]');
    if (authBlock) {
        const canvas = await html2canvas(authBlock, { scale: 3, useCORS: true, backgroundColor: '#ffffff' });
        const imgData = canvas.toDataURL('image/png');
        const imgProps = pdf.getImageProperties(imgData);
        const scaledHeight = (imgProps.height * CONTENT_WIDTH_MM) / imgProps.width;
        
        await addPageIfNeeded(scaledHeight, false);
        pdf.addImage(imgData, 'PNG', MARGIN_MM, currentY, CONTENT_WIDTH_MM, scaledHeight, undefined, 'FAST');
        currentY += scaledHeight;
    }
  
    const totalPages = pdf.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      pdf.setPage(i);
      pdf.setFontSize(8);
      pdf.setTextColor(150);
  
      const codeText = `Report ID: ${report.reportId || 'N/A'}`;
      pdf.text(codeText, MARGIN_MM, A4_HEIGHT_MM - (MARGIN_MM / 2));
  
      const pageText = `Page ${i} of ${totalPages}`;
      const pageTextWidth = pdf.getStringUnitWidth(pageText) * pdf.getFontSize() / pdf.internal.scaleFactor;
      pdf.text(pageText, A4_WIDTH_MM - MARGIN_MM - pageTextWidth, A4_HEIGHT_MM - (MARGIN_MM / 2));
    }
  
    const fileName = `${report.reportId || 'expense-report'}_${format(new Date(), 'yyyyMMddHHmmss')}.pdf`;
    return { pdf, fileName };
  };

  const handleSaveAndDownload = async () => {
    setIsSaving(true);
    toast({ title: 'Generating PDF...', description: 'Please wait while the PDF is being created for download.' });
    try {
        const result = await generatePdfData();
        if (result) {
            const { pdf, fileName } = result;
            pdf.save(fileName);
            toast({ title: 'PDF Downloaded', description: `Successfully saved as ${fileName}` });
        }
    } catch (error) {
        console.error("Error generating PDF:", error);
        toast({ title: 'Error', description: 'Failed to generate PDF for download.', variant: 'destructive' });
    } finally {
        setIsSaving(false);
        setIsSaveDialogOpen(false);
    }
  };
  
   const handleSaveAndArchive = async () => {
      if (!report) return;
      setIsSaving(true);
      toast({ title: 'Saving PDF to Archive...', description: 'Please wait while the PDF is being generated and archived.' });
      try {
          const result = await generatePdfData();
          if (result) {
            const { pdf, fileName } = result;
            const pdfDataUrl = pdf.output('datauristring');
            
            await updateExpenseReport(report.id, { folderId: report.folderId });

            const newPdf = await addPdf({
                name: fileName,
                dataUrl: pdfDataUrl,
                sourceReport: { id: report.id, title: report.title }
            });

            toast({ title: 'PDF Saved to Archive', description: `A copy of the PDF has been saved.` });
            setPdfToMove(newPdf.id);
            setIsMoveDialogOpen(true);
          }
      } catch (error) {
          console.error("Error saving PDF to archive:", error);
          toast({ title: 'Error', description: 'Failed to save PDF to archive.', variant: 'destructive' });
      } finally {
          setIsSaving(false);
          setIsSaveDialogOpen(false);
      }
  };

  const handleMoveToFolder = async (folderId: string | null) => {
    if (!pdfToMove || !report) return;
    setIsMoveDialogOpen(false);
    setIsSaving(true);
    try {
        await updatePdf(pdfToMove, { folderId: folderId ?? undefined });
        await updateExpenseReport(report.id, { folderId: folderId ?? undefined });

        toast({
            title: 'PDF Moved',
            description: `PDF has been moved to the selected folder.`,
        });
    } catch (error) {
        toast({ title: 'Error', description: 'Failed to move PDF.', variant: 'destructive' });
    } finally {
        setIsSaving(false);
        setPdfToMove(null);
    }
  };
  
  const renderLoadingSkeleton = () => (
      <main className="flex-1 p-4 sm:p-6 md:p-8 bg-muted/40">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-4">
            <Skeleton className="h-10 w-10 rounded-md" />
            <Skeleton className="h-8 w-48" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-24" />
          </div>
        </div>
        <div className="max-w-4xl mx-auto my-8">
            <div className="bg-white p-8 shadow-lg rounded-lg border">
                <Skeleton className="h-8 w-1/2 mb-4" />
                <Skeleton className="h-4 w-3/4 mb-8" />
                <Skeleton className="h-[500px] w-full" />
            </div>
        </div>
      </main>
  );

  if (loading) {
    return renderLoadingSkeleton();
  }

  if (!report) {
    return (
      <main className="flex-1 p-6 md:p-8 flex flex-col items-center justify-center text-center">
        <Calendar className="w-16 h-16 text-muted-foreground mb-4" />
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
    <>
    <main className="flex-1 flex flex-col font-sans">
        <header className="bg-background/80 backdrop-blur-sm p-4 flex items-center justify-between gap-4 sticky top-0 z-10 border-b">
             <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" asChild>
                    <Link href="/expense-report">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back to list</span>
                    </Link>
                </Button>
                <h1 className="font-headline text-xl sm:text-3xl font-semibold tracking-tight text-primary">Expense Report Preview</h1>
             </div>
             <div className="flex gap-2">
                <Dialog open={isSaveDialogOpen} onOpenChange={setIsSaveDialogOpen}>
                    <DialogTrigger asChild>
                        <Button disabled={isSaving}>
                            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                            Save Options
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Save PDF</DialogTitle>
                            <DialogDescription>Choose how you want to save the PDF report.</DialogDescription>
                        </DialogHeader>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
                            <Button variant="secondary" onClick={handleSaveAndDownload} disabled={isSaving}>
                                <Download className="mr-2 h-4 w-4" />
                                Save & Download
                            </Button>
                            <Button onClick={handleSaveAndArchive} disabled={isSaving}>
                                <FileArchive className="mr-2 h-4 w-4" />
                                Save to Archive
                            </Button>
                        </div>
                        <DialogFooter><DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose></DialogFooter>
                    </DialogContent>
                </Dialog>
                <Button asChild>
                    <Link href={`/expense-report/${report.id}/edit`}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit
                    </Link>
                </Button>
            </div>
        </header>

        <div className="flex-1 w-full bg-muted/40 p-4 sm:p-6 md:p-8 space-y-4">
            <div className="pdf-page-render bg-white shadow-lg mx-auto" style={{width: '21cm', minHeight: '29.7cm'}}>
                <div className="p-12 space-y-8">
                    <header className="flex flex-row justify-between items-start pb-4">
                        <div className="flex items-center gap-4">
                            {logo && <Image src={logo} alt="Company Logo" width={80} height={80} className="object-contain" />}
                            <h1 
                                className="font-semibold font-headline"
                                style={{
                                    fontSize: `${branding.fontSize}px`,
                                    color: branding.color,
                                    fontFamily: `'${branding.fontFamily}', sans-serif`,
                                }}
                            >{branding.text}</h1>
                        </div>
                        <div className="text-right">
                            <h2 className="text-2xl font-bold text-gray-800">{report.title}</h2>
                            <div className="text-gray-500 text-sm leading-tight">
                                <div>Report ID: {report.reportId}</div>
                                <div>Date: {safeFormatDate(report.createdAt)}</div>
                            </div>
                        </div>
                    </header>
                    
                    <Separator />
                    
                    <section className="grid grid-cols-2 gap-6 text-sm">
                        {client && (
                            <div>
                                <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2"><Building className="h-4 w-4 text-muted-foreground"/> Client</h3>
                                <div className="pl-6 text-gray-600 space-y-1">
                                    <p className="font-medium text-gray-900">{client.name}</p>
                                    {client.address && <p>{client.address}</p>}
                                    {client.email && <p>{client.email}</p>}
                                </div>
                            </div>
                        )}
                        {engineer && (
                            <div className="text-right">
                                <h3 className="font-semibold text-gray-800 flex items-center justify-end gap-2 mb-2"><User className="h-4 w-4 text-muted-foreground"/> Engineer</h3>
                                <div className="pr-6 text-gray-600 space-y-1">
                                    <p className="font-medium text-gray-900">{engineer.firstName} {engineer.lastName || ''}</p>
                                    {engineer.specialization && <p>{engineer.specialization}</p>}
                                    {engineer.email && <p>{engineer.email}</p>}
                                </div>
                            </div>
                        )}
                    </section>
                    
                    <section>
                         <h3 className="text-lg font-semibold text-gray-800 mb-4">Transactions</h3>
                         <div className="border rounded-lg overflow-hidden">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Description</TableHead>
                                        <TableHead>Category</TableHead>
                                        <TableHead>Type</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {groupedTransactions && Object.keys(groupedTransactions).sort().map(dateKey => (
                                        <React.Fragment key={dateKey}>
                                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                                            <TableCell colSpan={4} className="font-semibold text-foreground">
                                                {safeFormatDate(dateKey, 'PPP')}
                                            </TableCell>
                                        </TableRow>
                                        {groupedTransactions[dateKey].map((tx, index) => (
                                            <TableRow key={`${dateKey}-${index}`}>
                                                <TableCell className="font-medium">{tx.title}</TableCell>
                                                <TableCell>{getCategoryName(tx.categoryId)}</TableCell>
                                                <TableCell>
                                                    <Badge variant={tx.type === 'credit' ? 'secondary' : 'destructive'} className="capitalize">
                                                    {tx.type}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className={`text-right ${tx.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                                                    {formatCurrency(tx.amount, tx.currency)}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        </React.Fragment>
                                    ))}
                                    {(!groupedTransactions || Object.keys(groupedTransactions).length === 0) && (
                                        <TableRow><TableCell colSpan={4} className="h-24 text-center text-muted-foreground">No transactions</TableCell></TableRow>
                                    )}
                                </TableBody>
                                <TableFooter>
                                    <TableRow><TableCell colSpan={3}>Total Credit</TableCell><TableCell className="text-right text-green-600">{formatCurrency(totalCredit, currency)}</TableCell></TableRow>
                                    <TableRow><TableCell colSpan={3}>Total Debit</TableCell><TableCell className="text-right text-red-600">{formatCurrency(totalDebit, currency)}</TableCell></TableRow>
                                    <TableRow className="font-bold"><TableCell colSpan={3}>Balance</TableCell><TableCell className="text-right">{formatCurrency(balance, currency)}</TableCell></TableRow>
                                </TableFooter>
                            </Table>
                         </div>
                    </section>
                    
                    {report.engineerSignature && (
                        <div className="pt-16">
                            <h3 className="font-semibold text-xl text-gray-800 mb-6">Authorization</h3>
                            <div className="flex flex-row justify-around items-start mt-16">
                                <div className="flex flex-col items-center text-center text-sm w-1/3">
                                    <h4 className="font-semibold mb-2">Engineer</h4>
                                    <div className="relative w-48 h-24 mx-auto flex items-center justify-center p-2">
                                        <Image src={report.engineerSignature} alt="Engineer Signature" fill style={{objectFit: 'contain'}} />
                                    </div>
                                    {engineer && (
                                        <div className="pt-2 text-center mt-2 border-t border-gray-400 w-full">
                                            <p className="font-medium leading-none text-gray-900 pt-2">{engineer.firstName} {engineer.lastName || ''}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* Hidden container for PDF rendering logic */}
        <div ref={pdfContainerRef} className="fixed -z-[9999] -left-[9999px] top-0 opacity-0 bg-white" style={{ width: '21cm' }}>
            <div className="font-sans">
                {/* Header Block */}
                <div data-pdf-render-item="header">
                    <div className="p-12 pb-8">
                        <div className="p-1">
                            <header className="flex flex-row justify-between items-start pb-4">
                                <div className="flex items-center gap-4">
                                    {logo && <Image src={logo} alt="Company Logo" width={80} height={80} className="object-contain" />}
                                    <h1 className="font-semibold font-headline" style={{ fontSize: `${branding.fontSize}px`, color: branding.color, fontFamily: `'${branding.fontFamily}', sans-serif` }}>{branding.text}</h1>
                                </div>
                                <div className="text-right">
                                    <h2 className="text-2xl font-bold text-gray-800">{report.title}</h2>
                                    <div className="text-gray-500 text-sm leading-tight">
                                        <div>Report ID: {report.reportId}</div>
                                        <div>Date: {safeFormatDate(report.createdAt)}</div>
                                    </div>
                                </div>
                            </header>
                        </div>
                    </div>
                    <div className="px-12"><div className="p-1"><div className="border-t border-gray-200"></div></div></div>
                </div>

                {/* Details Block */}
                <div data-pdf-render-item="details">
                    <div className="p-12 pt-8">
                        <div className="p-1">
                            <section className="grid grid-cols-2 gap-6 text-sm">
                                {client && (
                                    <div>
                                        <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2"><Building className="h-4 w-4 text-muted-foreground"/> Client</h3>
                                        <div className="pl-6 text-gray-600 space-y-1">
                                            <p className="font-medium text-gray-900">{client.name}</p>
                                            {client.address && <p>{client.address}</p>}
                                            {client.email && <p>{client.email}</p>}
                                        </div>
                                    </div>
                                )}
                                {engineer && (
                                    <div className="text-right">
                                        <h3 className="font-semibold text-gray-800 flex items-center justify-end gap-2 mb-2"><User className="h-4 w-4 text-muted-foreground"/> Engineer</h3>
                                        <div className="pr-6 text-gray-600 space-y-1">
                                            <p className="font-medium text-gray-900">{engineer.firstName} {engineer.lastName || ''}</p>
                                            {engineer.specialization && <p>{engineer.specialization}</p>}
                                            {engineer.email && <p>{engineer.email}</p>}
                                        </div>
                                    </div>
                                )}
                            </section>
                        </div>
                    </div>
                </div>

                {/* Transactions Title Block */}
                <div data-pdf-render-item="transactions-title">
                     <div className="p-12 pb-4">
                        <div className="p-1">
                            <h3 className="text-lg font-semibold text-gray-800">Transactions</h3>
                        </div>
                    </div>
                </div>

                {/* Table Header for reuse */}
                <div data-pdf-table-header>
                    <div className="p-12 pt-0 pb-0">
                        <div className="p-1">
                             <table className="w-full text-left text-sm" style={{borderCollapse: 'collapse'}}>
                                <thead>
                                    <tr className="border-b-2 border-black">
                                        <th className="py-2 px-1 font-bold w-2/5">Description</th>
                                        <th className="py-2 px-1 font-bold w-1/5">Category</th>
                                        <th className="py-2 px-1 font-bold w-1/5">Type</th>
                                        <th className="py-2 px-1 font-bold text-right w-1/5">Amount</th>
                                    </tr>
                                </thead>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Individual Transaction Rows */}
                {groupedTransactions && Object.keys(groupedTransactions).sort().map(dateKey => (
                    <React.Fragment key={`pdf-date-group-${dateKey}`}>
                        <div data-pdf-tx-row>
                            <div className="p-12 pt-0 pb-0">
                                <div className="p-1">
                                     <table className="w-full text-left text-sm" style={{borderCollapse: 'collapse'}}>
                                        <tbody>
                                             <tr className="bg-gray-100 font-semibold">
                                                <td colSpan={4} className="py-1 px-1 ">{safeFormatDate(dateKey, 'PPP')}</td>
                                             </tr>
                                        </tbody>
                                     </table>
                                </div>
                            </div>
                        </div>
                        {groupedTransactions[dateKey].map((tx, index) => (
                             <div data-pdf-tx-row key={`pdf-tx-row-${dateKey}-${index}`}>
                                <div className="p-12 pt-0 pb-0">
                                    <div className="p-1">
                                         <table className="w-full text-left text-sm" style={{borderCollapse: 'collapse'}}>
                                            <tbody>
                                                <tr className="border-b">
                                                    <td className="py-2 px-1 w-2/5">{tx.title}</td>
                                                    <td className="py-2 px-1 w-1/5">{getCategoryName(tx.categoryId)}</td>
                                                    <td className="py-2 px-1 w-1/5 capitalize">{tx.type}</td>
                                                    <td className={`py-2 px-1 w-1/5 text-right ${tx.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(tx.amount, tx.currency)}</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </React.Fragment>
                 ))}
                
                {/* Table Footer/Summary Block */}
                <div data-pdf-render-item="summary">
                    <div className="p-12 pt-4">
                      <div className="p-1">
                         <table className="w-full text-left text-sm" style={{borderCollapse: 'collapse'}}>
                             <tfoot>
                                <tr className="border-t-2 border-black"><td colSpan={3} className="py-2 px-1 text-right font-bold w-4/5">Total Credit</td><td className="py-2 px-1 text-right text-green-600 w-1/5">{formatCurrency(totalCredit, currency)}</td></tr>
                                <tr><td colSpan={3} className="py-2 px-1 text-right font-bold w-4/5">Total Debit</td><td className="py-2 px-1 text-right text-red-600 w-1/5">{formatCurrency(totalDebit, currency)}</td></tr>
                                <tr className="border-t font-bold"><td colSpan={3} className="py-2 px-1 text-right w-4/5">Balance</td><td className="py-2 px-1 text-right w-1/5">{formatCurrency(balance, currency)}</td></tr>
                             </tfoot>
                         </table>
                      </div>
                    </div>
                </div>

                 {/* Authorization Block */}
                 <div data-pdf-render-item="authorization">
                     <div className="p-12">
                         <div className="p-1">
                            <div className="pt-16">
                                <h3 className="font-semibold text-xl text-gray-800 mb-6">Authorization</h3>
                                <div className="flex flex-row justify-around items-start mt-16">
                                    {report.engineerSignature && (
                                        <div className="flex flex-col items-center text-center text-sm w-1/3">
                                            <h4 className="font-semibold mb-2">Engineer</h4>
                                            <div className="relative w-48 h-24 mx-auto flex items-center justify-center p-2">
                                                <Image src={report.engineerSignature} alt="Engineer Signature" fill style={{objectFit: 'contain'}} />
                                            </div>
                                            {engineer && (
                                                <div className="pt-2 text-center mt-2 border-t border-gray-400 w-full">
                                                    <p className="font-medium leading-none text-gray-900 pt-2">{engineer.firstName} {engineer.lastName || ''}</p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

    </main>
    <MoveToFolderDialog
        isOpen={isMoveDialogOpen}
        onClose={() => setIsMoveDialogOpen(false)}
        onMove={handleMoveToFolder}
        isMoving={isSaving}
    />
    </>
  );
}

    
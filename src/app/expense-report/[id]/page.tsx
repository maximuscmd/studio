
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { type ExpenseReport, type Transaction, type SavedPdf } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, Building, User, Calendar, DollarSign, Download, Loader2, Save, FileArchive, Eye, Trash2, Folder } from 'lucide-react';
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
import { v4 as uuidv4 } from 'uuid';
import { MoveToFolderDialog } from '@/components/move-to-folder-dialog';

export default function ExpenseReportPreviewPage() {
  const params = useParams();
  const { reports: expenseReports, loading: expenseLoading, addPdfToReport, deletePdfFromReport, updateReport } = useExpenseReports();
  const { clients, loading: clientsLoading } = useClients();
  const { engineers, loading: engineersLoading } = useEngineers();

  const [report, setReport] = useState<ExpenseReport | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const { branding, loading: brandingLoading, logo } = useBranding();
  
  const pdfContainerRef = useRef<HTMLDivElement>(null);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [isMoveDialogOpen, setIsMoveDialogOpen] = useState(false);
  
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

  const generatePdfData = async (): Promise<{ pdf: jsPDF, fileName: string }> => {
    if (!report || !pdfContainerRef.current) throw new Error("Report data or PDF container not available");
    
    const pdf = new jsPDF('p', 'mm', 'a4');
    const A4_WIDTH_MM = 210;
    const A4_HEIGHT_MM = 297;
    const MARGIN_X_MM = 15;
    const MARGIN_Y_MM = 20;
    const CONTENT_WIDTH_MM = A4_WIDTH_MM - MARGIN_X_MM * 2;
    const renderScale = 2;

    let currentY = MARGIN_Y_MM;

    const renderElements = Array.from(pdfContainerRef.current.querySelectorAll<HTMLElement>('[data-pdf-render="true"]'));
    
    for (const element of renderElements) {
        const canvas = await html2canvas(element, { scale: renderScale, backgroundColor: '#ffffff', useCORS: true });
        const imgHeight = canvas.height;
        let scaledHeight = (imgHeight * CONTENT_WIDTH_MM) / canvas.width;
        
        if (currentY > MARGIN_Y_MM && currentY + scaledHeight > A4_HEIGHT_MM - MARGIN_Y_MM) {
            pdf.addPage();
            currentY = MARGIN_Y_MM;
        }
        
        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', MARGIN_X_MM, currentY, CONTENT_WIDTH_MM, scaledHeight);
        currentY += scaledHeight;
    }

    const totalPages = pdf.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFontSize(8);
        pdf.setTextColor(150);
        
        const codeText = `Report ID: ${report.reportId || 'N/A'}`;
        pdf.text(codeText, MARGIN_X_MM, A4_HEIGHT_MM - (MARGIN_Y_MM / 2));
        
        const pageText = `Page ${i} of ${totalPages}`;
        const pageTextWidth = pdf.getStringUnitWidth(pageText) * pdf.getFontSize() / pdf.internal.scaleFactor;
        pdf.text(pageText, A4_WIDTH_MM - MARGIN_X_MM - pageTextWidth, A4_HEIGHT_MM - (MARGIN_Y_MM / 2));
    }
    
    const fileName = `${report.reportId || 'expense-report'}_${format(new Date(), 'yyyyMMddHHmmss')}.pdf`;
    return { pdf, fileName };
  };

  const handleSaveAndDownload = async () => {
    setIsSaving(true);
    toast({ title: 'Generating PDF...', description: 'Please wait while the PDF is being created for download.' });
    try {
        const { pdf, fileName } = await generatePdfData();
        pdf.save(fileName);
        toast({ title: 'PDF Downloaded', description: `Successfully saved as ${fileName}` });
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
      toast({ title: 'Saving PDF to Report...', description: 'Please wait while the PDF is being generated and attached.' });
      try {
          const { pdf, fileName } = await generatePdfData();
          const pdfDataUrl = pdf.output('datauristring');
          
          await addPdfToReport(report.id, {
              name: fileName,
              dataUrl: pdfDataUrl,
          });

          toast({ title: 'PDF Saved', description: `A copy of the PDF has been saved with this report.` });
          setIsMoveDialogOpen(true); // Open folder dialog after saving
      } catch (error) {
          console.error("Error saving PDF to report:", error);
          toast({ title: 'Error', description: 'Failed to save PDF to report.', variant: 'destructive' });
      } finally {
          setIsSaving(false);
          setIsSaveDialogOpen(false);
      }
  };

  const handleMoveToFolder = async (folderId: string | null) => {
    if (!report) return;
    setIsMoveDialogOpen(false);
    setIsSaving(true);
    try {
        const updatedReport = {
            ...report,
            isArchived: true,
            folderId: folderId ?? undefined,
        };
        await updateReport(report.id, updatedReport);
        toast({
            title: 'Report Archived',
            description: `Report has been moved to the archive.`,
        });
    } catch (error) {
        toast({ title: 'Error', description: 'Failed to move report.', variant: 'destructive' });
    } finally {
        setIsSaving(false);
    }
  };


  const handleDeletePdf = async (pdfId: string) => {
    if (!report) return;
    if (confirm("Are you sure you want to delete this saved PDF? This action cannot be undone.")) {
      try {
        await deletePdfFromReport(report.id, pdfId);
        toast({ title: "PDF Deleted", description: "The saved PDF has been removed from this report." });
      } catch (error) {
        toast({ title: "Error", description: "Could not delete the saved PDF.", variant: 'destructive' });
      }
    }
  };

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

  const currentMonthYear = format(new Date(), 'MMMM yyyy');

  return (
    <>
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
                            Save & Archive
                        </Button>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline">Cancel</Button>
                        </DialogClose>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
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
                            <TableRow>
                                <TableCell colSpan={4} className="text-center h-24 text-muted-foreground">
                                No transactions found for this report.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                    <TableFooter>
                        <TableRow>
                            <TableCell colSpan={3}>Total Credit</TableCell>
                            <TableCell className="text-right text-green-600">{formatCurrency(totalCredit, currency)}</TableCell>
                        </TableRow>
                         <TableRow>
                            <TableCell colSpan={3}>Total Debit</TableCell>
                            <TableCell className="text-right text-red-600">{formatCurrency(totalDebit, currency)}</TableCell>
                        </TableRow>
                        <TableRow className="font-bold">
                            <TableCell colSpan={3}>Balance</TableCell>
                            <TableCell className="text-right">{formatCurrency(balance, currency)}</TableCell>
                        </TableRow>
                    </TableFooter>
                </Table>
            </div>
          </div>
          {report.engineerSignature && (
            <div className='pt-8'>
              <h3 className="font-semibold text-foreground mb-2">Engineer Signature</h3>
              <div className="flex flex-col items-center text-center text-sm p-4 max-w-xs mx-auto">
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
          {(report.savedPdfs && report.savedPdfs.length > 0) && (
            <>
              <Separator />
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-4">Saved PDF Reports</h3>
                <div className="border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>File Name</TableHead>
                        <TableHead>Date Saved</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.savedPdfs.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map(pdf => (
                        <TableRow key={pdf.id}>
                          <TableCell className="font-medium">{pdf.name}</TableCell>
                          <TableCell>{safeFormatDate(pdf.createdAt)}</TableCell>
                          <TableCell className="text-right">
                            <Button variant="outline" size="sm" asChild>
                              <a href={pdf.dataUrl} download={pdf.name}>
                                <Eye className="mr-2 h-4 w-4" /> View/Download
                              </a>
                            </Button>
                            <Button variant="ghost" size="icon" className="ml-2" onClick={() => handleDeletePdf(pdf.id)}>
                                <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </main>

    <MoveToFolderDialog
        isOpen={isMoveDialogOpen}
        onClose={() => setIsMoveDialogOpen(false)}
        onMove={handleMoveToFolder}
        isMoving={isSaving}
    />

    {/* Hidden container for PDF rendering */}
    <div className="fixed -z-[9999] -left-[9999px] top-0 w-[794px] bg-white font-sans text-black">
      <div ref={pdfContainerRef}>
        {report && (
          <>
            <div data-pdf-render="true" className="p-4">
                <header className="flex justify-between items-start">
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
                    <h2 className="text-2xl font-bold">{report.title}</h2>
                    <p className="text-sm">Report ID: {report.reportId}</p>
                    <p className="text-sm">Date: {safeFormatDate(report.createdAt)}</p>
                  </div>
                </header>
                <div className="mt-4 border-t"></div>
            </div>
            
            <div data-pdf-render="true" className="p-4">
                <div className="grid grid-cols-2 gap-6 text-sm">
                    <div>
                        <h3 className="font-bold mb-1">Client</h3>
                        {client ? (
                          <>
                            <p>{client.name}</p>
                            <p>{client.address}</p>
                            <p>{client.email}</p>
                          </>
                        ) : <p>N/A</p>}
                    </div>
                     <div className="text-left">
                        <h3 className="font-bold mb-1">Engineer</h3>
                         {engineer ? (
                          <>
                            <p>{engineer.firstName} {engineer.lastName || ''}</p>
                            <p>{engineer.companyName}</p>
                            <a href={`mailto:${engineer.email}`} className="text-blue-600 hover:underline">{engineer.email}</a>
                          </>
                        ) : <p>N/A</p>}
                    </div>
                </div>
            </div>

            <div data-pdf-render="true" className="px-4">
                <table className="w-full text-left text-sm" style={{borderCollapse: 'collapse'}}>
                    <thead>
                        <tr className="border-b">
                            <th className="py-2 px-4 font-bold">Description</th>
                            <th className="py-2 px-4 font-bold">Category</th>
                            <th className="py-2 px-4 font-bold">Type</th>
                            <th className="py-2 px-4 font-bold text-right">Amount</th>
                        </tr>
                    </thead>
                </table>
            </div>
            
            {groupedTransactions && Object.keys(groupedTransactions).sort().map(dateKey => (
                <div key={`pdf-date-${dateKey}`} data-pdf-render="true" className="px-4">
                    <table className="w-full text-left text-sm" style={{borderCollapse: 'collapse'}}>
                        <tbody>
                            <tr className="bg-gray-100">
                                <td colSpan={4} className="py-1 px-4 font-semibold">
                                    {safeFormatDate(dateKey, 'PPP')}
                                </td>
                            </tr>
                            {groupedTransactions[dateKey].map((tx, index) => (
                                <tr key={`pdf-tx-${dateKey}-${index}`} className="border-b">
                                    <td className="py-2 px-4">{tx.title}</td>
                                    <td className="py-2 px-4">{getCategoryName(tx.categoryId)}</td>
                                    <td className="py-2 px-4 capitalize">{tx.type}</td>
                                    <td className="py-2 px-4 text-right">{formatCurrency(tx.amount, tx.currency)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ))}
            
            <div data-pdf-render="true" className="px-4">
                <table className="w-full text-left text-sm" style={{borderCollapse: 'collapse'}}>
                    <tfoot>
                        <tr className="border-t">
                            <td colSpan={3} className="py-2 px-4 text-right font-bold">Total Credit</td>
                            <td className="py-2 px-4 text-right">{formatCurrency(totalCredit, currency)}</td>
                        </tr>
                        <tr>
                            <td colSpan={3} className="py-2 px-4 text-right font-bold">Total Debit</td>
                            <td className="py-2 px-4 text-right">{formatCurrency(totalDebit, currency)}</td>
                        </tr>
                        <tr className="border-t font-bold">
                            <td colSpan={3} className="py-2 px-4 text-right">Balance</td>
                            <td className="py-2 px-4 text-right">{formatCurrency(balance, currency)}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            <div data-pdf-render="true" className="px-4 pt-12">
              <div className="text-left">
                  <h3 className="font-bold mb-1">Authorization</h3>
                   <p className="text-sm">Report ID: {report.reportId || 'N/A'}</p>
                  <p className="text-sm">Financial report for the month of {currentMonthYear}</p>
              </div>
              <div className="flex flex-col items-start space-y-8 mt-4">
                  <div className="flex flex-col items-center text-sm w-1/3 text-left">
                      <h3 className="font-bold mb-2 self-start">Engineer Signature</h3>
                      <div className="relative w-48 h-24 mx-auto flex items-center justify-center p-2 self-start ml-0">
                          {report.engineerSignature && <Image src={report.engineerSignature} alt="Engineer Signature" fill style={{objectFit: 'contain'}} />}
                      </div>
                      {engineer && (
                          <div className="pt-2 text-center mt-2 w-48 mx-auto self-start ml-0">
                              <p className="font-medium leading-none text-foreground">{engineer.firstName} {engineer.lastName || ''}</p>
                              <div className="mt-4 border-t w-full"></div>
                              <p className="text-xs">Signature</p>
                          </div>
                      )}
                  </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
    </>
  );
}

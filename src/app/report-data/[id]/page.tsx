

'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { type Report, type ReportFormData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, FileText, Loader2, Save, Edit } from 'lucide-react';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import { Skeleton } from '@/components/ui/skeleton';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useToast } from '@/hooks/use-toast';
import { useBranding } from '@/contexts/branding-context';
import { generateReportPages, Page } from '@/lib/page-splitter';
import { useAuth } from '@/contexts/auth-context';
import { SignatureDialog } from '@/components/signature-dialog';

export default function ReportPreviewPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { reports, loading, updateReport } = useReports();
  const [report, setReport] = useState<Report | null>(null);
  const [isSavingPdf, setIsSavingPdf] = useState(false);
  const { toast } = useToast();
  const { branding, loading: brandingLoading, logo } = useBranding();
  const { authenticatedClient, isAdmin, authenticatedTechnician } = useAuth();
  const [signatureState, setSignatureState] = useState<{ open: boolean, approvalIndex: number | null, type: 'engineer' | 'client' }>({ open: false, approvalIndex: null, type: 'engineer' });

  const reportId = Array.isArray(params.id) ? params.id[0] : params.id;
  const fromEngineerId = searchParams.get('fromEngineer');

  useEffect(() => {
    const foundReport = reports.find(r => r.id === reportId);
    if (foundReport) {
      setReport(foundReport);
    }
  }, [reportId, reports]);
  
  const reportCodeText = report?.client?.code ? `${report.client.code}/${report.reportCode}` : report?.reportCode || '';

  const backLink = fromEngineerId ? `/engineer-data/${fromEngineerId}` : '/report-data';

  const handleSaveAsPdf = async () => {
    const pagesToPrint = document.querySelectorAll<HTMLDivElement>('.pdf-page-render');
    if (!report || pagesToPrint.length === 0) {
        toast({ title: 'Error', description: 'Report data or pages not available for printing.', variant: 'destructive' });
        return;
    }

    setIsSavingPdf(true);
    toast({ title: 'Generating PDF...', description: 'Please wait, this may take a moment.' });
    
    // Ensure all images are loaded before capturing
    const images = Array.from(document.querySelectorAll('.pdf-page-render img'));
    const imagePromises = images.map(img => {
        if (img.complete) return Promise.resolve();
        return new Promise(resolve => {
            img.onload = resolve;
            img.onerror = resolve; 
        });
    });

    await Promise.all([...imagePromises, document.fonts.ready]);
    await new Promise(resolve => setTimeout(resolve, 500)); 

    const A4_WIDTH_MM = 210;
    const A4_HEIGHT_MM = 297;
    const MARGIN_MM = 20;
    const CONTENT_WIDTH_MM = A4_WIDTH_MM - MARGIN_MM * 2;
    
    const pdf = new jsPDF('p', 'mm', 'a4');
    
    try {
        for (let i = 0; i < pagesToPrint.length; i++) {
            const pageElement = pagesToPrint[i];
            if (i > 0) {
                pdf.addPage();
            }

            const canvas = await html2canvas(pageElement, { scale: 3, useCORS: true, backgroundColor: '#ffffff', logging: false });
            const imgData = canvas.toDataURL('image/png', 1.0);
            const imgProps = pdf.getImageProperties(imgData);
            const pageHeight = (imgProps.height * CONTENT_WIDTH_MM) / imgProps.width;

            pdf.addImage(imgData, 'PNG', MARGIN_MM, MARGIN_MM, CONTENT_WIDTH_MM, pageHeight, undefined, 'FAST');
        }

        // Add page numbers to all pages
        for (let i = 1; i <= pagesToPrint.length; i++) {
            pdf.setPage(i);
            pdf.setFontSize(8);
            pdf.setTextColor(150);
            
            const codeText = `Report Code: ${reportCodeText}`;
            pdf.text(codeText, MARGIN_MM, A4_HEIGHT_MM - (MARGIN_MM / 2));
            
            const pageText = `Page ${i} of ${pagesToPrint.length}`;
            const pageTextWidth = pdf.getStringUnitWidth(pageText) * pdf.getFontSize() / pdf.internal.scaleFactor;
            pdf.text(pageText, A4_WIDTH_MM - MARGIN_MM - pageTextWidth, A4_HEIGHT_MM - (MARGIN_MM / 2));
        }

        const fileName = `${reportCodeText.replace(/\//g, '-') || 'report'}.pdf`;
        pdf.save(fileName);
        toast({ title: 'PDF Saved', description: `Successfully saved as ${fileName}` });

    } catch (error) {
        console.error("PDF generation failed:", error);
        toast({ title: "PDF Error", description: "Could not generate the PDF. Please try again.", variant: "destructive" });
    } finally {
        setIsSavingPdf(false);
    }
  };


  const safeDate = (d: any) => {
    try {
      const date = d instanceof Date ? d : new Date(d);
      return isNaN(date.getTime()) ? new Date() : date;
    } catch {
      return new Date();
    }
  };

  const reportPages = useMemo(() => {
    if (!report) return [];
    return generateReportPages(report);
  }, [report]);

  const handleSignatureSave = async (signature: string) => {
    if (!report) return;

    if (signatureState.type === 'engineer') {
      try {
        await updateReport(report.id, { signature });
        toast({ title: 'Signature Saved', description: 'Your signature has been successfully added to the report.' });
      } catch (error) {
        toast({ title: 'Error', description: 'Failed to save signature.', variant: 'destructive' });
      }
    } else if (signatureState.type === 'client' && signatureState.approvalIndex !== null) {
      const newApprovals = [...(report.approvals || [])];
      newApprovals[signatureState.approvalIndex] = {
        ...newApprovals[signatureState.approvalIndex],
        signature,
      };

      try {
        await updateReport(report.id, { approvals: newApprovals });
        toast({ title: 'Signature Saved', description: 'Your signature has been successfully added to the report.' });
      } catch (error) {
        toast({ title: 'Error', description: 'Failed to save signature.', variant: 'destructive' });
      }
    }

    setSignatureState({ open: false, approvalIndex: null, type: 'engineer' });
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
  
  if ((loading || brandingLoading) && !report) {
    return renderLoadingSkeleton();
  }

  if (!report) {
    return (
      <main className="flex-1 p-6 md:p-8 flex flex-col items-center justify-center text-center">
        <FileText className="w-16 h-16 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Report Not Found</h1>
        <p className="text-muted-foreground mb-4">The report you are looking for does not exist or has been deleted.</p>
        <Button asChild>
          <Link href="/report-data">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Reports
          </Link>
        </Button>
      </main>
    );
  }

  const renderPageContent = (page: Page) => {
    switch (page.type) {
      case 'HEADER':
        return (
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
                      <div>{reportCodeText}</div>
                      <div>{report.date && <span>{format(safeDate(report.date), 'PPP')}</span>}</div>
                  </div>
              </div>
          </header>
        );
      case 'CLIENT_INFO':
        return (
          <>
            <div className="border-t border-gray-200"></div>
            <section>
              <div className="space-y-4">
                <h3 className="font-semibold text-lg text-gray-800">Client:</h3>
                <div className="text-sm pl-7">
                  <p className="font-medium text-gray-900">{report.clientName}</p>
                  {report.client && (
                    <div className="text-gray-600 text-xs space-y-1 mt-1">
                      <p><span className="font-semibold">Address:</span> {report.client.address || 'N/A'}</p>
                      <p><span className="font-semibold">Email:</span> {report.client.email || 'N/A'}</p>
                      <p><span className="font-semibold">Phone:</span> {report.client.phone || 'N/A'}</p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </>
        );
      case 'WORK_ENTRY_HEADER':
        const { work, workIndex } = page.data;
        return (
          <div className="border-t border-gray-200 pt-8">
            <section className="pt-2">
                <div className="flex justify-between items-start mb-4">
                    <h3 className="font-semibold text-xl text-gray-800">Work Entry #{workIndex + 1}</h3>
                    {work.date && <p className="text-sm text-gray-500">Date: {format(safeDate(work.date), 'PPP')}</p>}
                </div>
                 <div className="flex justify-between items-start text-sm mb-4">
                    <div className="space-y-1">
                        <h4 className="font-semibold">Engineer:</h4>
                        <div className="pl-6">
                            <p className="font-medium text-gray-900">{work.engineer.firstName} {work.engineer.lastName || ''}</p>
                            {work.engineer.specialization && <p className="text-gray-500 text-xs"><span className="font-semibold">Specialization:</span> {work.engineer.specialization}</p>}
                        </div>
                    </div>
                    <div className="space-y-1 text-right">
                        <h4 className="font-semibold">Machine Details:</h4>
                        <div className="pr-6"><p className="font-medium text-gray-900">{work.machineName || 'N/A'}</p></div>
                    </div>
                </div>
            </section>
          </div>
        );
      case 'ACTIVITY':
        const { activity, activityIndex } = page.data;
        return (
          <div className="mt-6 space-y-4">
            <div className="space-y-2">
                <div className="flex justify-between items-center p-2 rounded-md">
                    <h4 className="font-semibold text-sm">Activity #{activityIndex+1}</h4>
                    <div className="grid grid-cols-3 gap-2 text-xs text-right text-gray-500">
                        <div><p className="font-medium">Start</p><p className="text-gray-800">{activity.startTime || 'N/A'}</p></div>
                        <div><p className="font-medium">End</p><p className="text-gray-800">{activity.endTime || 'N/A'}</p></div>
                        <div><p className="font-medium">Total</p><p className="text-gray-800">{activity.totalTime || 'N/A'}</p></div>
                    </div>
                </div>
                <div className="p-4 border border-gray-200 rounded-md text-sm min-h-[100px]"><p className="whitespace-pre-wrap text-gray-800">{activity.content || 'No content provided.'}</p></div>
            </div>
            {activity.attachments && activity.attachments.length > 0 && (
                 <div className="pt-4">
                    <h5 className="font-semibold text-sm mb-2">Attachments:</h5>
                    <div className="grid grid-cols-4 gap-4">
                    {activity.attachments.map((att, attIndex) => (
                        <div key={`preview-att-${attIndex}`} className="flex flex-col gap-1">
                            <a href={att.url} target="_blank" rel="noopener noreferrer" className="block relative w-full aspect-square border border-gray-200 rounded-md overflow-hidden hover:opacity-80 transition-opacity">
                                {att.type.startsWith('image/') ? (
                                    <Image src={att.url} alt={att.comment || att.name} width={120} height={120} className="object-cover w-full h-full" />
                                ) : (
                                    <div className="flex flex-col items-center justify-center p-2 h-full bg-gray-50"><FileText className="w-6 h-6 text-gray-400" /></div>
                                )}
                            </a>
                            {att.comment && <div className="text-[10px] text-center text-gray-500 whitespace-pre-wrap leading-tight">{att.comment}</div>}
                        </div>
                    ))}
                    </div>
                </div>
            )}
          </div>
        );
      case 'SIGNATURES':
        const allApprovals = report.approvals || [];
        const loggedInContact = authenticatedClient?.contact;
        const loggedInContactName = loggedInContact ? `${loggedInContact.firstName} ${loggedInContact.lastName || ''}`.trim().toLowerCase() : null;
        
        const canEngineerSign = authenticatedTechnician?.id === report.ownerId;
        const firstEngineer = report.works?.[0]?.engineer;

        return (
          <div className="pt-16">
            <h3 className="font-semibold text-xl text-gray-800 mb-4">Signature Authorization</h3>
            <div className="text-sm mt-1 mb-2 text-gray-500 leading-tight">
                <div>Report Code: {reportCodeText}</div>
                <div>Date: {report.date ? format(safeDate(report.date), 'PPP') : 'N/A'}</div>
            </div>
            <p className="text-xs text-gray-400 italic mb-6">
                This authorization is automatically generated by the system in realtime based on when this document was created.
            </p>
             <div className="flex flex-row justify-around items-start mt-16">
                {firstEngineer && (
                    <div className="flex flex-col items-center text-center text-sm w-1/3">
                        <h4 className="font-semibold mb-2">Engineer</h4>
                        <div className="relative w-48 h-24 mx-auto flex items-center justify-center p-2">
                           {report.signature ? (
                                <div className="relative w-full h-full">
                                    <Image src={report.signature} alt="Engineer Signature" fill style={{objectFit: 'contain'}} />
                                    {canEngineerSign && (
                                        <Button 
                                            variant="outline" 
                                            size="icon" 
                                            className="absolute -top-2 -right-2 h-7 w-7"
                                            onClick={() => setSignatureState({ open: true, approvalIndex: null, type: 'engineer' })}
                                        >
                                            <Edit className="h-4 w-4"/>
                                        </Button>
                                    )}
                                </div>
                            ) : canEngineerSign ? (
                                <Button
                                  variant="secondary"
                                  onClick={() => setSignatureState({ open: true, approvalIndex: null, type: 'engineer' })}
                                >
                                  <Edit className="mr-2 h-4 w-4" />
                                  Sign Here
                                </Button>
                            ) : (
                              <div className="text-xs text-muted-foreground italic">Signature required</div>
                            )}
                        </div>
                        <div className="pt-2 text-center mt-2 border-t border-gray-400 w-full">
                            <p className="font-medium leading-none text-gray-900 pt-2">{(firstEngineer.firstName + ' ' + (firstEngineer.lastName || '')).trim()}</p>
                            <p className="text-gray-500 text-xs">{(firstEngineer.specialization || 'Engineer').trim()}</p>
                        </div>
                    </div>
                )}
                {allApprovals.map((approval, index) => {
                  const isClientPermitted = !!loggedInContactName && !!approval.name && approval.name.trim().toLowerCase() === loggedInContactName;
                  const isEngineerPermitted = !!authenticatedTechnician;
                  const canSign = isClientPermitted || isEngineerPermitted;

                  return (
                    <div key={index} className="flex flex-col items-center text-center text-sm w-1/3">
                        <h4 className="font-semibold mb-2">Client</h4>
                        <div className="relative w-48 h-24 mx-auto flex items-center justify-center p-2">
                            {approval.signature ? (
                                 <div className="relative w-full h-full">
                                    <Image src={approval.signature} alt={`Client Signature ${index + 1}`} fill style={{objectFit: 'contain'}} />
                                    {canSign && (
                                        <Button 
                                            variant="outline" 
                                            size="icon" 
                                            className="absolute -top-2 -right-2 h-7 w-7"
                                            onClick={() => setSignatureState({ open: true, approvalIndex: index, type: 'client' })}
                                        >
                                            <Edit className="h-4 w-4"/>
                                        </Button>
                                    )}
                                </div>
                            ) : canSign ? (
                                <Button
                                  variant="secondary"
                                  onClick={() => setSignatureState({ open: true, approvalIndex: index, type: 'client' })}
                                >
                                  <Edit className="mr-2 h-4 w-4" />
                                  Sign Here
                                </Button>
                            ) : (
                              <div className="text-xs text-muted-foreground italic">Signature required</div>
                            )}
                        </div>
                        <div className="pt-2 text-center mt-2 border-t border-gray-400 w-full">
                            <p className="font-medium leading-none text-gray-900 pt-2">{approval.name || ' '}</p>
                            <p className="text-gray-500 text-xs">{approval.position || ' '}</p>
                        </div>
                    </div>
                )})}
            </div>
          </div>
        );
      default:
        return null;
    }
  };
  
  return (
    <>
    <main className="flex-1 flex flex-col font-sans">
       <header className="bg-background/80 backdrop-blur-sm p-4 flex items-center justify-between gap-4 sticky top-0 z-10 border-b">
            <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
                <Link href={backLink}>
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back</span>
                </Link>
            </Button>
            <h1 className="font-headline text-xl sm:text-3xl font-semibold tracking-tight text-primary">Report Preview</h1>
            </div>
            {(isAdmin || authenticatedTechnician) && (
              <div className="flex gap-2">
                  <Button onClick={handleSaveAsPdf} disabled={isSavingPdf}>
                      {isSavingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                      Save as PDF
                  </Button>
                  <Button asChild>
                      <Link href={`/report-data/${report.id}/edit`}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                      </Link>
                  </Button>
              </div>
            )}
        </header>

      <div className="flex-1 w-full bg-muted/40 p-4 sm:p-6 md:p-8 font-sans">
        <div className="mx-auto space-y-4">
          {reportPages.map((page, pageIndex) => (
            <div key={`page-${pageIndex}`} className="pdf-page-render bg-white shadow-lg" style={{width: '21cm', minHeight: '29.7cm'}}>
              <div className="p-12 space-y-8">
                {page.map((item, itemIndex) => (
                  <div key={`item-${pageIndex}-${itemIndex}`}>
                    {renderPageContent(item)}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
    <SignatureDialog
        isOpen={signatureState.open}
        onClose={() => setSignatureState({ open: false, approvalIndex: null, type: 'engineer' })}
        value={
          signatureState.type === 'engineer'
            ? report?.signature || ''
            : signatureState.approvalIndex !== null
            ? report?.approvals?.[signatureState.approvalIndex]?.signature || ''
            : ''
        }
        onSave={handleSignatureSave}
    />
    </>
  );
}





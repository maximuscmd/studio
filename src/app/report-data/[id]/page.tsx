
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { type Report } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, FileText, Building, Calendar, Mail, Phone, MapPin, Briefcase, HardHat, Clock, Save, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useToast } from '@/hooks/use-toast';

export default function ReportPreviewPage() {
  const params = useParams();
  const { reports, loading } = useReports();
  const [report, setReport] = useState<Report | null>(null);
  const [isSavingPdf, setIsSavingPdf] = useState(false);
  const { toast } = useToast();

  const pdfContainerRef = useRef<HTMLDivElement>(null);
  const pdfClientRef = useRef<HTMLDivElement>(null);
  const pdfWorkRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pdfSignatureRef = useRef<HTMLDivElement>(null);

  const reportId = Array.isArray(params.id) ? params.id[0] : params.id;

  useEffect(() => {
    const foundReport = reports.find(r => r.id === reportId);
    if (foundReport) {
      setReport(foundReport);
      // Initialize refs for each work entry
      pdfWorkRefs.current = foundReport.works?.map(() => null) || [];
    }
  }, [reportId, reports]);
  
  const reportCodeText = report?.client?.code ? `${report.client.code}/${report.reportCode}` : report?.reportCode || '';

  const handleSaveAsPdf = async () => {
    if (!report || !pdfContainerRef.current) return;

    setIsSavingPdf(true);
    toast({ title: 'Generating PDF...', description: 'Please wait while the PDF is being created.' });

    try {
        const pdf = new jsPDF('p', 'mm', 'a4');
        const A4_WIDTH_MM = 210;
        const A4_HEIGHT_MM = 297;
        const MARGIN_MM = 20;
        const CONTENT_WIDTH_MM = A4_WIDTH_MM - (MARGIN_MM * 2);
        
        const renderScale = 3;
        let currentY = MARGIN_MM;
        
        const addSectionToPdf = async (element: HTMLElement | null): Promise<void> => {
            if (!element) return;
            
            const canvas = await html2canvas(element, { scale: renderScale, backgroundColor: '#ffffff', logging: false, useCORS: true });
            const imgData = canvas.toDataURL('image/png');
            const imgWidth = canvas.width;
            const imgHeight = canvas.height;
            let scaledHeight = (imgHeight * CONTENT_WIDTH_MM) / imgWidth;

            if (currentY > MARGIN_MM && currentY + scaledHeight > A4_HEIGHT_MM - MARGIN_MM) {
                pdf.addPage();
                currentY = MARGIN_MM;
            }

            pdf.addImage(imgData, 'PNG', MARGIN_MM, currentY, CONTENT_WIDTH_MM, scaledHeight);
            currentY += scaledHeight;

        };

        // 1. Add Client Section
        await addSectionToPdf(pdfClientRef.current);
        
        // 2. Add Work Entry Sections, one by one
        for (const workRef of pdfWorkRefs.current) {
            if (workRef) {
                // Check if new page is needed before adding the work entry
                const canvas = await html2canvas(workRef, { scale: renderScale, backgroundColor: '#ffffff', logging: false, useCORS: true });
                const imgData = canvas.toDataURL('image/png');
                const imgWidth = canvas.width;
                const imgHeight = canvas.height;
                const scaledHeight = (imgHeight * CONTENT_WIDTH_MM) / imgWidth;

                if (currentY + scaledHeight > A4_HEIGHT_MM - MARGIN_MM) {
                    pdf.addPage();
                    currentY = MARGIN_MM;
                } else if (currentY > MARGIN_MM) {
                    currentY += 10; // Add some space before the next section if not on a new page
                }

                pdf.addImage(imgData, 'PNG', MARGIN_MM, currentY, CONTENT_WIDTH_MM, scaledHeight);
                currentY += scaledHeight;
            }
        }
        
        // 3. Add Signature Section
        if (pdfSignatureRef.current) {
            const signatureCanvas = await html2canvas(pdfSignatureRef.current, { scale: renderScale, backgroundColor: '#ffffff', logging: false, useCORS: true });
            const signatureImgData = signatureCanvas.toDataURL('image/png');
            const signatureImgWidth = signatureCanvas.width;
            const signatureImgHeight = signatureCanvas.height;
            const signatureScaledHeight = (signatureImgHeight * CONTENT_WIDTH_MM) / signatureImgWidth;

            if (currentY + signatureScaledHeight > A4_HEIGHT_MM - MARGIN_MM) {
                pdf.addPage();
                currentY = MARGIN_MM;
            } else {
                 currentY += 10; // Add some space before signature
            }

           await addSectionToPdf(pdfSignatureRef.current);
        }
        
        const totalPages = pdf.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
            pdf.setPage(i);
            pdf.setFontSize(8);
            pdf.setTextColor(150);
            
            const codeText = `Report Code: ${reportCodeText}`;
            pdf.text(codeText, MARGIN_MM, A4_HEIGHT_MM - (MARGIN_MM / 2));
            
            const pageText = `Page ${i} of ${totalPages}`;
            const pageTextWidth = pdf.getStringUnitWidth(pageText) * pdf.getFontSize() / pdf.internal.scaleFactor;
            pdf.text(pageText, A4_WIDTH_MM - MARGIN_MM - pageTextWidth, A4_HEIGHT_MM - (MARGIN_MM / 2));
        }

        const fileName = `${reportCodeText.replace(/\//g, '-') || 'report'}.pdf`;
        pdf.save(fileName);

        toast({ title: 'PDF Saved', description: `Successfully saved as ${fileName}` });

    } catch (error) {
        console.error("Error generating PDF:", error);
        toast({ title: 'Error', description: 'Failed to generate PDF.', variant: 'destructive' });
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
  
  const chunkAttachments = (attachments: any[], size: number) => {
      const chunks = [];
      for (let i = 0; i < attachments.length; i += size) {
          chunks.push(attachments.slice(i, i + size));
      }
      return chunks;
  };

  const renderLoadingSkeleton = () => (
      <main className="flex-1 p-4 sm:p-6 md:p-8 bg-background">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-4">
            <Skeleton className="h-10 w-10 rounded-md" />
            <Skeleton className="h-8 w-48" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-24" />
          </div>
        </div>
        <div className="max-w-4xl mx-auto my-8">
            <div className="p-8 shadow-lg rounded-lg border">
                <Skeleton className="h-8 w-1/2 mb-4" />
                <Skeleton className="h-4 w-3/4 mb-8" />
                <Skeleton className="h-64 w-full" />
            </div>
        </div>
      </main>
  );
  
  if (loading && !report) {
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

  return (
    <>
      <main className="flex-1 flex flex-col p-4 sm:p-6 md:p-8">
        <header className="bg-background/80 backdrop-blur-sm py-2 mb-4 flex items-center justify-between gap-4 sticky top-0 z-10 -mx-4 -mt-4 sm:-mx-6 md:-mx-8 px-4 sm:px-6 md:px-8 border-b">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
              <Link href="/report-data">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back to reports</span>
              </Link>
            </Button>
            <h1 className="font-headline text-xl sm:text-3xl font-semibold tracking-tight text-primary">Report Preview</h1>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleSaveAsPdf} disabled={isSavingPdf}>
              {isSavingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              {isSavingPdf ? 'Saving...' : 'Save as PDF'}
            </Button>
            <Button asChild>
              <Link href={`/report-data/${report.id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </Link>
            </Button>
          </div>
        </header>

         <div className="max-w-5xl mx-auto w-full">
            <div className="bg-card text-card-foreground p-6 sm:p-8 rounded-lg border shadow-sm">
                <header className="flex flex-col items-start text-left space-y-4 pb-4">
                    <h1 className="text-4xl font-semibold text-primary font-headline">SOLNA</h1>
                    <div className="w-full">
                        <h2 className="text-2xl font-bold text-foreground">{report.title}</h2>
                        <p className="text-muted-foreground text-sm">
                        {report.reportCode && <span>Report Code: {reportCodeText}</span>}
                        {report.reportCode && report.date && <span className="mx-2">·</span>}
                        {report.date && <span>{format(safeDate(report.date), 'PPP')}</span>}
                        </p>
                    </div>
                </header>
                <Separator className="my-6" />
                <section>
                    <div className="space-y-4">
                        <h3 className="font-semibold text-lg text-foreground flex items-center gap-2"><Building className="h-5 w-5 text-primary" /> Client</h3>
                        <div className="text-sm pl-7">
                            <p className="font-medium text-foreground">{report.clientName}</p>
                            {report.client && (
                                <div className="text-muted-foreground text-xs space-y-1 mt-1">
                                {report.client.code && <p>Code: {report.client.code}</p>}
                                {report.client.email && <div className="flex items-center gap-2"><Mail className="h-3 w-3" /><span>{report.client.email}</span></div>}
                                {report.client.phone && <div className="flex items-center gap-2"><Phone className="h-3 w-3" /><span>{report.client.phone}</span></div>}
                                {report.client.address && <div className="flex items-start gap-2"><MapPin className="h-3 w-3 mt-0.5" /><span>{report.client.address}</span></div>}
                                </div>
                            )}
                        </div>
                    </div>
                </section>
                
                {report.works?.map((work, workIndex) => (
                    <React.Fragment key={`work-entry-${workIndex}`}>
                        <Separator className="my-6" />
                        <section>
                        <div className="flex justify-between items-start mb-4">
                            <h3 className="font-semibold text-xl text-foreground">Work Entry #{workIndex + 1}</h3>
                            {work.date && <p className="text-sm text-muted-foreground">{format(safeDate(work.date), 'PPP')}</p>}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 text-sm mb-4">
                            <div className="space-y-1">
                                <h4 className="font-semibold flex items-center gap-2"><Briefcase className="h-4 w-4 text-primary" /> Engineer</h4>
                                <div className="pl-6">
                                    <p className="font-medium text-foreground">{work.engineer.firstName} {work.engineer.lastName || ''}</p>
                                    {work.engineer.specialization && <p className="text-muted-foreground text-xs">{work.engineer.specialization}</p>}
                                </div>
                            </div>
                            <div className="space-y-1">
                                <h4 className="font-semibold flex items-center gap-2"><HardHat className="h-4 w-4 text-primary" /> Machine Details</h4>
                                 <div className="pl-6">
                                    <p className="font-medium text-foreground">{work.machineName || 'N/A'}</p>
                                </div>
                            </div>
                        </div>
                        </section>

                        {work.activities?.map((activity, activityIndex) => (
                        <React.Fragment key={`activity-${activityIndex}`}>
                            <div className="mt-4 space-y-4">
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center p-2 rounded-md">
                                        <h4 className="font-semibold text-sm">Activity #{activityIndex+1}</h4>
                                        <div className="grid grid-cols-3 gap-2 text-xs text-right text-muted-foreground">
                                            <div><p className="font-medium">Start</p><p className="text-foreground">{activity.startTime || 'N/A'}</p></div>
                                            <div><p className="font-medium">End</p><p className="text-foreground">{activity.endTime || 'N/A'}</p></div>
                                            <div><p className="font-medium">Total</p><p className="text-foreground">{activity.totalTime || 'N/A'}</p></div>
                                        </div>
                                    </div>
                                    <div className="p-4 border rounded-md text-sm min-h-[100px]"><p className="whitespace-pre-wrap">{activity.content || 'No content provided.'}</p></div>
                                </div>
                            
                                {activity.attachments && activity.attachments.length > 0 && (
                                    <div className="pt-2">
                                        <h5 className="font-semibold text-sm mb-2">Attachments:</h5>
                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                                            {activity.attachments.map((att, attIndex) => (
                                                <div key={`preview-att-${attIndex}`} className="flex flex-col gap-2">
                                                    <a href={att.url} target="_blank" rel="noopener noreferrer" className="block relative w-full aspect-square border rounded-md overflow-hidden hover:opacity-80 transition-opacity">
                                                        {att.type.startsWith('image/') ? (
                                                            <Image src={att.url} alt={att.comment || att.name} width={150} height={150} className="object-cover w-full h-full" />
                                                        ) : (
                                                            <div className="flex flex-col items-center justify-center p-4 h-full bg-muted">
                                                                <FileText className="w-8 h-8 text-muted-foreground" />
                                                            </div>
                                                        )}
                                                    </a>
                                                    {att.comment && <div className="text-xs text-center text-muted-foreground whitespace-pre-wrap">{att.comment}</div>}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </React.Fragment>
                        ))}
                    </React.Fragment>
                ))}

                {(report.signature || (report.approvals && report.approvals.length > 0)) && (
                    <>
                    <Separator className="my-8" />
                    <section>
                        <h3 className="font-semibold text-xl text-foreground mb-4">Signatures</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
                            <div className="flex flex-col items-center text-center text-sm">
                                <h4 className="font-semibold mb-2">Engineer</h4>
                                <div className="relative w-48 h-24 mx-auto flex items-center justify-center rounded-md p-2 border">
                                    {report.signature ? <Image src={report.signature} alt="Engineer Signature" fill style={{objectFit: 'contain'}} /> : <span className="text-xs text-muted-foreground">No Signature</span>}
                                </div>
                                {report.works?.[0]?.engineer && (
                                    <div className="pt-2 text-center mt-2">
                                        <p className="font-medium leading-none text-foreground">{(report.works[0].engineer.firstName + ' ' + (report.works[0].engineer.lastName || '')).trim()}</p>
                                        <p className="text-muted-foreground text-xs">{(report.works[0].engineer.specialization || 'Engineer').trim()}</p>
                                    </div>
                                )}
                            </div>
                            {(report.approvals || []).map((approval, index) => (
                                <div key={index} className="flex flex-col items-center text-center text-sm">
                                <h4 className="font-semibold mb-2">Client</h4>
                                <div className="relative w-48 h-24 mx-auto flex items-center justify-center rounded-md p-2 border">
                                    {approval.signature ? <Image src={approval.signature} alt={`Client Signature ${index + 1}`} fill style={{objectFit: 'contain'}} /> : <span className="text-xs text-muted-foreground">No Signature</span>}
                                </div>
                                {(approval.name || approval.position) && (
                                    <div className="pt-2 text-center mt-2">
                                        <p className="font-medium leading-none text-foreground">{approval.name || ' '}</p>
                                        <p className="text-muted-foreground text-xs">{approval.position || ' '}</p>
                                    </div>
                                )}
                                </div>
                            ))}
                        </div>
                    </section>
                    </>
                )}
            </div>
         </div>
      </main>
      
      {/* Hidden container for PDF rendering */}
      <div ref={pdfContainerRef} className="fixed -z-[9999] -left-[9999px] top-0 w-[794px] bg-white text-black font-sans">
        {report && (
          <>
            {/* Section 1: Client Info */}
            <div ref={pdfClientRef} className="p-4">
                <header className="flex flex-col items-start text-left space-y-4 pb-4">
                    <h1 className="text-[96px] font-semibold text-primary font-headline">SOLNA</h1>
                    <div className="w-full">
                        <h2 className="text-[64px] font-bold text-gray-900 leading-none">{report.title}</h2>
                        <p className="text-gray-500 text-[32px]">
                        {report.reportCode && <span>Report Code: {reportCodeText}</span>}
                        {report.reportCode && report.date && <span className="mx-2">·</span>}
                        {report.date && <span>{format(safeDate(report.date), 'PPP')}</span>}
                        </p>
                    </div>
                </header>
                <div className="my-6 border-t border-gray-200"></div>
                <section>
                    <div className="space-y-4">
                        <h3 className="font-semibold text-[48px] text-gray-900 flex items-center gap-2"><Building className="h-5 w-5 text-primary" /> Client</h3>
                        <div className="text-[40px] pl-7">
                            <p className="font-medium text-gray-800">{report.clientName}</p>
                            {report.client && (
                                <div className="text-gray-600 text-[32px] space-y-1 mt-1">
                                {report.client.code && <p>Code: {report.client.code}</p>}
                                {report.client.email && <div className="flex items-center gap-2"><Mail className="h-3 w-3" /><span>{report.client.email}</span></div>}
                                {report.client.phone && <div className="flex items-center gap-2"><Phone className="h-3 w-3" /><span>{report.client.phone}</span></div>}
                                {report.client.address && <div className="flex items-start gap-2"><MapPin className="h-3 w-3 mt-0.5" /><span>{report.client.address}</span></div>}
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            </div>

            {/* Section 2: Work Entries (one div per entry) */}
            {report.works?.map((work, workIndex) => (
                <div key={`pdf-work-${workIndex}`} ref={el => pdfWorkRefs.current[workIndex] = el} className="p-4">
                    <div className="my-2 border-t border-gray-200 pb-4"></div>
                    <section className="pb-4">
                        <div className="flex justify-between items-start mb-4 pb-4">
                            <h3 className="font-semibold text-xl text-gray-900">Work Entry #{workIndex + 1}</h3>
                            {work.date && <p className="text-sm text-gray-500">{format(safeDate(work.date), 'PPP')}</p>}
                        </div>
                        <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm mb-4 pb-4">
                            <div className="space-y-1">
                                <h4 className="font-semibold flex items-center gap-2"><Briefcase className="h-4 w-4 text-primary" /> Engineer</h4>
                                <div className="pl-6">
                                    <p className="font-medium text-gray-800">{work.engineer.firstName} {work.engineer.lastName || ''}</p>
                                    {work.engineer.specialization && <p className="text-gray-600 text-xs">{work.engineer.specialization}</p>}
                                </div>
                            </div>
                            <div className="space-y-1">
                                <h4 className="font-semibold flex items-center gap-2"><HardHat className="h-4 w-4 text-primary" /> Machine Details</h4>
                                <div className="pl-6">
                                    <p className="font-medium text-gray-800">{work.machineName || 'N/A'}</p>
                                </div>
                            </div>
                        </div>
                    </section>
                    {work.activities?.map((activity, activityIndex) => (
                        <div key={`pdf-activity-${activityIndex}`} className="pb-4">
                            <div className="mt-4 space-y-4 pb-4">
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center p-2 rounded-md">
                                        <h4 className="font-semibold text-sm">Activity #{activityIndex+1}</h4>
                                        <div className="grid grid-cols-3 gap-2 text-xs text-right text-gray-500">
                                            <div><p className="font-medium">Start</p><p className="text-gray-800">{activity.startTime || 'N/A'}</p></div>
                                            <div><p className="font-medium">End</p><p className="text-gray-800">{activity.endTime || 'N/A'}</p></div>
                                            <div><p className="font-medium">Total</p><p className="text-gray-800">{activity.totalTime || 'N/A'}</p></div>
                                        </div>
                                    </div>
                                    <div className="p-4 border border-gray-200 rounded-md text-sm min-h-[100px]"><p className="whitespace-pre-wrap">{activity.content || 'No content provided.'}</p></div>
                                </div>
                            
                                {activity.attachments && chunkAttachments(activity.attachments, 4).map((chunk, chunkIndex) => (
                                    <div key={`pdf-att-chunk-${chunkIndex}`} className="mt-4 pb-4">
                                        <h5 className="font-semibold text-sm mb-2">Attachments:</h5>
                                        <div className="grid grid-cols-4 gap-4">
                                            {chunk.map((att, attIndex) => (
                                                <div key={`pdf-att-${chunkIndex}-${attIndex}`} className="flex flex-col gap-2">
                                                    <div className="block relative w-full aspect-square border rounded-md overflow-hidden">
                                                        {att.type.startsWith('image/') ? (
                                                            <Image src={att.url} alt={att.comment || att.name} width={200} height={200} className="object-cover w-full h-full" />
                                                        ) : (
                                                            <div className="flex flex-col items-center justify-center p-4 h-full">
                                                                <FileText className="w-8 h-8 text-gray-400" />
                                                            </div>
                                                        )}
                                                    </div>
                                                    {att.comment && <div className="text-xs text-center text-gray-500 whitespace-pre-wrap">{att.comment}</div>}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            ))}
            
            {/* Section 3: Signatures */}
            {(report.signature || (report.approvals && report.approvals.length > 0)) && (
                <div ref={pdfSignatureRef} className="p-4">
                  <div className="my-2 border-t border-gray-200"></div>
                  <section className="text-center">
                    <h3 className="font-semibold text-xl text-gray-900 mt-4">Signature Authorization</h3>
                    <p className="text-sm text-gray-500 mt-1 mb-2">
                      Report Code: {reportCodeText} | Date: {format(safeDate(report.date), 'PPP')}
                    </p>
                    <p className="text-xs text-gray-400 italic mb-6">
                      This authorization is automatically generated by the system in realtime based on when this document was created.
                    </p>
                    <div className="flex flex-row justify-around items-start">
                        <div className="flex flex-col items-center text-center text-sm w-1/3">
                            <h4 className="font-semibold mb-2">Engineer</h4>
                            <div className="relative w-48 h-24 mx-auto flex items-center justify-center rounded-md p-2 border border-gray-200">
                                {report.signature ? <Image src={report.signature} alt="Engineer Signature" fill style={{objectFit: 'contain'}} /> : <span className="text-xs text-gray-400">No Signature</span>}
                            </div>
                            {report.works?.[0]?.engineer && (
                                <div className="pt-2 text-center mt-2">
                                    <p className="font-medium leading-none text-gray-800">{(report.works[0].engineer.firstName + ' ' + (report.works[0].engineer.lastName || '')).trim()}</p>
                                    <p className="text-muted-foreground text-xs">{(report.works[0].engineer.specialization || 'Engineer').trim()}</p>
                                </div>
                            )}
                        </div>
                        {(report.approvals || []).map((approval, index) => (
                            <div key={`pdf-approval-${index}`} className="flex flex-col items-center text-center text-sm w-1/3">
                            <h4 className="font-semibold mb-2">Client</h4>
                            <div className="relative w-48 h-24 mx-auto flex items-center justify-center rounded-md p-2 border border-gray-200">
                                {approval.signature ? <Image src={approval.signature} alt={`Client Signature ${index + 1}`} fill style={{objectFit: 'contain'}} /> : <span className="text-xs text-gray-400">No Signature</span>}
                            </div>
                            {(approval.name || approval.position) && (
                                <div className="pt-2 text-center mt-2">
                                    <p className="font-medium leading-none text-gray-800">{approval.name || ' '}</p>
                                    <p className="text-gray-500 text-xs">{approval.position || ' '}</p>
                                </div>
                            )}
                            </div>
                        ))}
                    </div>
                  </section>
                </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

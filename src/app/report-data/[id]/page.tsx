
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { type Report } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, FileText, Loader2, Save } from 'lucide-react';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import { Skeleton } from '@/components/ui/skeleton';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useToast } from '@/hooks/use-toast';
import { useBranding } from '@/contexts/branding-context';

export default function ReportPreviewPage() {
  const params = useParams();
  const { reports, loading } = useReports();
  const [report, setReport] = useState<Report | null>(null);
  const [isSavingPdf, setIsSavingPdf] = useState(false);
  const { toast } = useToast();
  const { branding, loading: brandingLoading, logo } = useBranding();

  const pdfContainerRef = useRef<HTMLDivElement>(null);

  const reportId = Array.isArray(params.id) ? params.id[0] : params.id;

  useEffect(() => {
    const foundReport = reports.find(r => r.id === reportId);
    if (foundReport) {
      setReport(foundReport);
    }
  }, [reportId, reports]);
  
  const reportCodeText = report?.client?.code ? `${report.client.code}/${report.reportCode}` : report?.reportCode || '';

  const handleSaveAsPdf = async () => {
    const container = pdfContainerRef.current;
    if (!report || !container) return;

    setIsSavingPdf(true);
    toast({ title: 'Generating PDF...', description: 'Please wait while the PDF is being created.' });
    
    // --- Pre-computation checks ---
    const images = Array.from(container.querySelectorAll('img'));
    const imagePromises = images.map(img => {
        if (img.complete) return Promise.resolve();
        return new Promise(resolve => {
            img.onload = resolve;
            img.onerror = resolve; // Resolve on error too to not block forever
        });
    });
    
    await Promise.all([ ...imagePromises, document.fonts.ready ]);
    await new Promise(resolve => setTimeout(resolve, 300));
    // --- End of pre-computation ---

    const pdf = new jsPDF('p', 'mm', 'a4');
    const A4_WIDTH_MM = 210;
    const MARGIN_MM = 15;
    const A4_HEIGHT_MM = 297;
    
    const pageNodes = container.querySelectorAll('.pdf-page-render');

    for (let i = 0; i < pageNodes.length; i++) {
        const pageNode = pageNodes[i] as HTMLElement;
        if (i > 0) {
            pdf.addPage();
        }

        const canvas = await html2canvas(pageNode, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            logging: false,
            width: pageNode.offsetWidth,
            height: pageNode.offsetHeight
        });

        const imgData = canvas.toDataURL('image/png', 1.0);
        const pageHeightMM = (canvas.height * (A4_WIDTH_MM - MARGIN_MM * 2)) / canvas.width;
        let finalHeight = pageHeightMM > (A4_HEIGHT_MM - MARGIN_MM * 2) ? (A4_HEIGHT_MM - MARGIN_MM * 2) : pageHeightMM;

        pdf.addImage(imgData, 'PNG', MARGIN_MM, MARGIN_MM, A4_WIDTH_MM - (MARGIN_MM * 2), finalHeight);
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
    setIsSavingPdf(false);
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
      if (!attachments) return chunks;
      for (let i = 0; i < attachments.length; i += size) {
          chunks.push(attachments.slice(i, i + size));
      }
      return chunks;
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
            <div className="bg-background p-8 shadow-lg rounded-lg border">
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

  return (
    <main className="flex-1 flex flex-col p-4 sm:p-6 md:p-8 bg-muted/40 font-sans">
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

        <div className="w-full" ref={pdfContainerRef}>
            {/* Page 1: Header, Client Info, First Work Entry */}
            <div className="pdf-page-render bg-white shadow-lg my-8 mx-auto p-8" style={{width: '21cm', minHeight: '29.7cm'}}>
                
                <header className="flex flex-row justify-between items-start space-y-4 sm:space-y-0 pb-4">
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
                    <div className="w-full sm:w-auto text-right">
                        <h2 className="text-2xl font-bold text-gray-800">{report.title}</h2>
                        <div className="text-gray-500 text-sm leading-tight">
                            <div>{reportCodeText}</div>
                            <div>{report.date && <span>{format(safeDate(report.date), 'PPP')}</span>}</div>
                        </div>
                    </div>
                </header>
                
                <div className="border-t my-6 border-gray-200"></div>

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
                
                {report.works?.map((work, workIndex) => (
                    <div className="mt-8" key={`work-${workIndex}`}>
                        <div className="border-t my-6 border-gray-200"></div>
                        <section>
                            <div className="flex justify-between items-start mb-4">
                                <h3 className="font-semibold text-xl text-gray-800">Work Entry #{workIndex + 1}</h3>
                                {work.date && <p className="text-sm text-gray-500">Date: {format(safeDate(work.date), 'PPP')}</p>}
                            </div>
                            <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm mb-4">
                                <div className="space-y-1">
                                    <h4 className="font-semibold">Engineer:</h4>
                                    <div className="pl-6">
                                        <p className="font-medium text-gray-900">{work.engineer.firstName} {work.engineer.lastName || ''}</p>
                                        {work.engineer.specialization && <p className="text-gray-500 text-xs"><span className="font-semibold">Specialization:</span> {work.engineer.specialization}</p>}
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <h4 className="font-semibold">Machine Details:</h4>
                                    <div className="pl-6"><p className="font-medium text-gray-900">{work.machineName || 'N/A'}</p></div>
                                </div>
                            </div>
                        </section>
                        {work.activities?.map((activity, activityIndex) => (
                            <div className="mt-6 space-y-4" key={`activity-${activityIndex}`}>
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center bg-gray-50 p-2 rounded-md">
                                        <h4 className="font-semibold text-sm">Activity #{activityIndex+1}</h4>
                                        <div className="grid grid-cols-3 gap-2 text-xs text-right text-gray-500">
                                            <div><p className="font-medium">Start</p><p className="text-gray-800">{activity.startTime || 'N/A'}</p></div>
                                            <div><p className="font-medium">End</p><p className="text-gray-800">{activity.endTime || 'N/A'}</p></div>
                                            <div><p className="font-medium">Total</p><p className="text-gray-800">{activity.totalTime || 'N/A'}</p></div>
                                        </div>
                                    </div>
                                    <div className="p-4 border border-gray-200 rounded-md text-sm min-h-[100px]"><p className="whitespace-pre-wrap text-gray-800">{activity.content || 'No content provided.'}</p></div>
                                </div>
                            </div>
                        ))}
                    </div>
                ))}
            </div>

            {/* Attachments Pages */}
            {report.works?.flatMap(work => work.activities || []).flatMap(activity => activity.attachments || []).length > 0 &&
                chunkAttachments(report.works?.flatMap(work => work.activities || []).flatMap(activity => activity.attachments || []), 15).map((attachmentChunk, chunkIndex) => (
                    <div className="pdf-page-render bg-white shadow-lg my-8 mx-auto p-8" style={{width: '21cm', minHeight: '29.7cm'}} key={`attachment-page-${chunkIndex}`}>
                        <h3 className="font-semibold text-xl text-gray-800 mb-6">Attachments (Page {chunkIndex + 1})</h3>
                        <div className="grid grid-cols-5 gap-4">
                            {attachmentChunk.map((att, attIndex) => (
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
                ))
            }

            {/* Signature Page */}
            {(report.signature || (report.approvals && report.approvals.length > 0)) && (
                <div className="pdf-page-render bg-white shadow-lg my-8 mx-auto p-8" style={{width: '21cm', minHeight: '29.7cm'}}>
                    <div className="flex-grow flex flex-col justify-between h-full">
                         <div>
                            <h3 className="font-semibold text-xl text-gray-800 mb-4">Signature Authorization</h3>
                            <div className="text-sm mt-1 mb-2 text-gray-500 leading-tight">
                                <div>Report Code: {reportCodeText}</div>
                                <div>Date: {report.date ? format(safeDate(report.date), 'PPP') : 'N/A'}</div>
                            </div>
                            <p className="text-xs text-gray-400 italic mb-6">
                                This authorization is automatically generated by the system in realtime based on when this document was created.
                            </p>
                         </div>

                        <div className="flex flex-row justify-around items-end py-8 flex-grow">
                            <div className="flex flex-col items-center text-center text-sm w-1/3">
                                <h4 className="font-semibold mb-2">Engineer</h4>
                                <div className="relative w-48 h-24 mx-auto flex items-center justify-center p-2">
                                    {report.signature ? <Image src={report.signature} alt="Engineer Signature" fill style={{objectFit: 'contain'}} /> : <span className="text-xs text-gray-400">No Signature</span>}
                                </div>
                                <div className="pt-2 text-center mt-2 border-t border-gray-400 w-full">
                                    {report.works?.[0]?.engineer && (
                                        <>
                                          <p className="font-medium leading-none text-gray-900 pt-2">{(report.works[0].engineer.firstName + ' ' + (report.works[0].engineer.lastName || '')).trim()}</p>
                                          <p className="text-gray-500 text-xs">{(report.works[0].engineer.specialization || 'Engineer').trim()}</p>
                                        </>
                                    )}
                                </div>
                            </div>
                            {(report.approvals || []).map((approval, index) => (
                                <div key={index} className="flex flex-col items-center text-center text-sm w-1/3">
                                    <h4 className="font-semibold mb-2">Client</h4>
                                    <div className="relative w-48 h-24 mx-auto flex items-center justify-center p-2">
                                        {approval.signature ? <Image src={approval.signature} alt={`Client Signature ${index + 1}`} fill style={{objectFit: 'contain'}} /> : <span className="text-xs text-gray-400">No Signature</span>}
                                    </div>
                                    <div className="pt-2 text-center mt-2 border-t border-gray-400 w-full">
                                        {(approval.name || approval.position) && (
                                          <>
                                            <p className="font-medium leading-none text-gray-900 pt-2">{approval.name || ' '}</p>
                                            <p className="text-gray-500 text-xs">{approval.position || ' '}</p>
                                          </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                         <div></div>
                    </div>
                </div>
            )}
        </div>
    </main>
  );

}

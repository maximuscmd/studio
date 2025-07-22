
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
import { Separator } from '@/components/ui/separator';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useToast } from '@/hooks/use-toast';
import { useBranding } from '@/contexts/branding-context';

const LOGO_STORAGE_KEY = 'company-logo';

export default function ReportPreviewPage() {
  const params = useParams();
  const { reports, loading } = useReports();
  const [report, setReport] = useState<Report | null>(null);
  const [isSavingPdf, setIsSavingPdf] = useState(false);
  const [logo, setLogo] = useState<string | null>(null);
  const { toast } = useToast();
  const { branding, loading: brandingLoading } = useBranding();

  const pdfContainerRef = useRef<HTMLDivElement>(null);

  const reportId = Array.isArray(params.id) ? params.id[0] : params.id;

  useEffect(() => {
    const foundReport = reports.find(r => r.id === reportId);
    if (foundReport) {
      setReport(foundReport);
    }
  }, [reportId, reports]);

  useEffect(() => {
    const storedLogo = localStorage.getItem(LOGO_STORAGE_KEY);
    if (storedLogo) {
      setLogo(storedLogo);
    }
    const handleStorageChange = (e: StorageEvent) => {
        if (e.key === LOGO_STORAGE_KEY) {
            setLogo(e.newValue);
        }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => {
        window.removeEventListener('storage', handleStorageChange);
    };
  }, []);
  
  const reportCodeText = report?.client?.code ? `${report.client.code}/${report.reportCode}` : report?.reportCode || '';

 const handleSaveAsPdf = async () => {
    if (!report || !pdfContainerRef.current) return;

    setIsSavingPdf(true);
    toast({ title: 'Generating PDF...', description: 'Please wait while the PDF is being created.' });

    try {
        const pdf = new jsPDF('p', 'mm', 'a4');
        const A4_WIDTH_MM = 210;
        const A4_HEIGHT_MM = 297;
        const MARGIN_MM = 15;
        const CONTENT_WIDTH_MM = A4_WIDTH_MM - MARGIN_MM * 2;
        
        const renderScale = 2;
        let currentY = MARGIN_MM;

        const addContent = async (element: HTMLElement) => {
            const canvas = await html2canvas(element, { scale: renderScale, backgroundColor: '#ffffff', logging: false, useCORS: true });
            const imgData = canvas.toDataURL('image/png');
            const imgWidth = canvas.width;
            const imgHeight = canvas.height;
            const scaledHeight = (imgHeight * CONTENT_WIDTH_MM) / imgWidth;
            
            if (currentY + scaledHeight > A4_HEIGHT_MM - MARGIN_MM) {
               if (scaledHeight <= A4_HEIGHT_MM - (MARGIN_MM * 2)) {
                 pdf.addPage();
                 currentY = MARGIN_MM;
               }
            }
            
            pdf.addImage(imgData, 'PNG', MARGIN_MM, currentY, CONTENT_WIDTH_MM, scaledHeight);
            currentY += scaledHeight + 0;
        };

        const processNode = async (node: ChildNode) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
                const element = node as HTMLElement;
                
                 if (element.hasAttribute('data-pdf-page-break-before')) {
                    if (currentY > MARGIN_MM) {
                        pdf.addPage();
                        currentY = MARGIN_MM;
                    }
                }

                if (element.classList.contains('pdf-render-item')) {
                    const elementHeightInPixels = element.offsetHeight * renderScale;
                    const scaledHeightInMM = (elementHeightInPixels * CONTENT_WIDTH_MM) / (element.offsetWidth * renderScale);
                    
                    if (currentY + scaledHeightInMM > A4_HEIGHT_MM - MARGIN_MM && currentY > MARGIN_MM) {
                       if (scaledHeightInMM < (A4_HEIGHT_MM - MARGIN_MM * 2)) {
                           pdf.addPage();
                           currentY = MARGIN_MM;
                       }
                    }
                    await addContent(element);
                
                } else {
                    for (const childNode of Array.from(element.childNodes)) {
                        await processNode(childNode);
                    }
                }
            }
        };
        
        if (pdfContainerRef.current) {
            // Force a page break before the signature section
            const signatureSection = pdfContainerRef.current.querySelector('[data-pdf-signature-section]');
            if(signatureSection) {
              const breakDiv = document.createElement('div');
              breakDiv.setAttribute('data-pdf-page-break-before', 'true');
              signatureSection.before(breakDiv);
            }

             const nodesToProcess = Array.from(pdfContainerRef.current.childNodes);
             for (const childNode of nodesToProcess) {
                await processNode(childNode);
             }
        }
        
        // Add footer to all pages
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
                <header className="flex flex-col sm:flex-row justify-between items-start space-y-4 sm:space-y-0 pb-4">
                    <div className="flex items-center gap-4">
                      {logo && <Image src={logo} alt="Company Logo" width={80} height={80} className="object-contain" />}
                      <h1 
                        className="font-semibold font-headline"
                        style={{
                            fontSize: `${branding.fontSize}px`,
                            color: branding.color,
                            fontFamily: branding.fontFamily,
                        }}
                      >{branding.text}</h1>
                    </div>
                    <div className="w-full sm:w-auto sm:text-right">
                        <h2 className="text-2xl font-bold text-foreground">{report.title}</h2>
                        <div className="text-muted-foreground text-sm leading-tight">
                            <div>{reportCodeText}</div>
                            <div>{report.date && <span>{format(safeDate(report.date), 'PPP')}</span>}</div>
                        </div>
                    </div>
                </header>
                <Separator className="my-6" />
                <section>
                    <div className="space-y-4">
                        <h3 className="font-semibold text-lg text-foreground">Client:</h3>
                        <div className="text-sm pl-7">
                            <p className="font-medium text-foreground">{report.clientName}</p>
                            {report.client && (
                                <div className="text-muted-foreground text-xs space-y-1 mt-1">
                                <p><span className="font-semibold">Address:</span> {report.client.address || 'N/A'}</p>
                                <p><span className="font-semibold">Email:</span> {report.client.email || 'N/A'}</p>
                                <p><span className="font-semibold">Phone:</span> {report.client.phone || 'N/A'}</p>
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
                            {work.date && <p className="text-sm text-muted-foreground">Date: {format(safeDate(work.date), 'PPP')}</p>}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 text-sm mb-4">
                            <div className="space-y-1">
                                <h4 className="font-semibold">Engineer:</h4>
                                <div className="pl-6">
                                    <p className="font-medium text-foreground">{work.engineer.firstName} {work.engineer.lastName || ''}</p>
                                    {work.engineer.specialization && <p className="text-muted-foreground text-xs"><span className="font-semibold">Specialization:</span> {work.engineer.specialization}</p>}
                                </div>
                            </div>
                            <div className="space-y-1">
                                <h4 className="font-semibold">Machine Details:</h4>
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
                                                            <div className="flex flex-col items-center justify-center p-4 h-full">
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
                                <div className="relative w-48 h-24 mx-auto flex items-center justify-center p-2">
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
                                <div className="relative w-48 h-24 mx-auto flex items-center justify-center p-2">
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
      <div className="fixed -z-[9999] -left-[9999px] top-0 w-[794px] bg-white font-sans">
        <div ref={pdfContainerRef}>
            {report && (
            <>
                <div className="pdf-render-item p-4">
                  <header className="flex flex-row justify-between items-start space-y-4 sm:space-y-0 pb-4">
                      <div className="flex items-center gap-4">
                        {logo && <Image src={logo} alt="Company Logo" width={80} height={80} className="object-contain" />}
                        <h1 
                            className="font-semibold"
                            style={{
                                fontSize: `${branding.fontSize}px`,
                                color: branding.color,
                                fontFamily: `'${branding.fontFamily}', sans-serif`,
                            }}
                        >{branding.text}</h1>
                      </div>
                      <div className="w-full sm:w-auto sm:text-right">
                          <h2 className="text-2xl font-bold text-black">{report.title}</h2>
                          <div className="text-black text-sm leading-tight">
                              <div>{reportCodeText}</div>
                              <div>{report.date && <span>{format(safeDate(report.date), 'PPP')}</span>}</div>
                          </div>
                      </div>
                  </header>
                </div>
                <div className="pdf-render-item p-4 pt-0">
                    <div className="border-t"></div>
                </div>

                <div className="pdf-render-item p-4">
                    <div className="space-y-4">
                        <h3 className="font-semibold text-lg text-black">Client:</h3>
                        <div className="text-sm pl-7">
                            <p className="font-medium text-black">{report.clientName}</p>
                            {report.client && (
                                <div className="text-black text-xs space-y-1 mt-1">
                                <p><span className="font-semibold">Address:</span> {report.client.address || 'N/A'}</p>
                                <p><span className="font-semibold">Email:</span> {report.client.email || 'N/A'}</p>
                                <p><span className="font-semibold">Phone:</span> {report.client.phone || 'N/A'}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {report.works?.map((work, workIndex) => (
                    <div key={`pdf-work-${workIndex}`}>
                        <div className="pdf-render-item p-4 pb-0">
                            <div className="border-t"></div>
                        </div>
                        <div className="p-4">
                            <div className="pdf-render-item pb-4">
                                <div className="flex justify-between items-start">
                                    <h3 className="text-xl font-semibold text-black">Work Entry #{workIndex + 1}</h3>
                                    {work.date && <p className="text-sm text-black">Date: {format(safeDate(work.date), 'PPP')}</p>}
                                </div>
                            </div>
                             <div className="pdf-render-item grid grid-cols-2 gap-x-8">
                                <div>
                                    <p className="text-base text-black">Engineer</p>
                                    <p className="text-lg font-medium text-black">{work.engineer.firstName} {work.engineer.lastName || ''}</p>
                                    <div className="mt-2">
                                        <p className="text-base text-black">Specialization</p>
                                        <p className="text-lg font-medium text-black">{work.engineer.specialization || 'N/A'}</p>
                                    </div>
                                </div>
                                <div>
                                    <p className="text-base text-black">Machine Details</p>
                                    <p className="text-lg font-medium text-black">{work.machineName || 'N/A'}</p>
                                </div>
                            </div>
                        </div>

                        {work.activities?.map((activity, activityIndex) => (
                            <div key={`pdf-activity-${activityIndex}`} className="px-4">
                                <div className="pdf-render-item pt-4">
                                    <div className="flex justify-between items-center rounded-md p-2">
                                        <h4 className="font-semibold text-base text-black">Activity #{activityIndex+1}</h4>
                                        <div className="grid grid-cols-3 gap-2 text-sm text-right text-black">
                                            <div><p className="font-medium">Start</p><p>{activity.startTime || 'N/A'}</p></div>
                                            <div><p className="font-medium">End</p><p>{activity.endTime || 'N/A'}</p></div>
                                            <div><p className="font-medium">Total</p><p>{activity.totalTime || 'N/A'}</p></div>
                                        </div>
                                    </div>
                                </div>
                                <div className="pdf-render-item mt-1">
                                    <div className="p-4 border rounded-md text-sm min-h-[100px] text-black"><p className="whitespace-pre-wrap">{activity.content || 'No content provided.'}</p></div>
                                </div>
                            
                                {activity.attachments && chunkAttachments(activity.attachments, 4).map((chunk, chunkIndex) => (
                                    <div key={`pdf-att-chunk-${chunkIndex}`} className="pdf-render-item mt-4">
                                        <h5 className="font-semibold text-sm mb-2 text-black">Attachments:</h5>
                                        <div className="grid grid-cols-4 gap-4">
                                            {chunk.map((att, attIndex) => (
                                                <div key={`pdf-att-${chunkIndex}-${attIndex}`} className="flex flex-col gap-2">
                                                    <div className="block relative w-full aspect-square border rounded-md overflow-hidden">
                                                        {att.type.startsWith('image/') ? (
                                                            <Image src={att.url} alt={att.comment || att.name} width={200} height={200} className="object-cover w-full h-full" />
                                                        ) : (
                                                            <div className="flex flex-col items-center justify-center p-4 h-full">
                                                                <FileText className="w-8 h-8 text-black" />
                                                            </div>
                                                        )}
                                                    </div>
                                                    {att.comment && <div className="text-xs text-center whitespace-pre-wrap text-black">{att.comment}</div>}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                ))}
            
                {/* Signature Section */}
                 <div data-pdf-signature-section="true">
                    <div className="pdf-render-item p-4 text-left">
                        <h3 className="text-xl font-semibold text-black mt-4">Signature Authorization</h3>
                         <div className="text-sm mt-1 mb-2 text-black leading-tight">
                            <div>Report Code: {reportCodeText}</div>
                            <div>Date: {report.date ? format(safeDate(report.date), 'PPP') : 'N/A'}</div>
                        </div>
                        <p className="text-xs text-black italic mb-6">
                            This authorization is automatically generated by the system in realtime based on when this document was created.
                        </p>
                    </div>
                    <div className="pdf-render-item p-4">
                        <div className="flex flex-row justify-around items-start">
                            <div className="flex flex-col items-center text-center text-sm w-1/3">
                                <h4 className="font-semibold mb-2 text-black">Engineer</h4>
                                <div className="relative w-48 h-24 mx-auto flex items-center justify-center">
                                    {report.signature ? <Image src={report.signature} alt="Engineer Signature" fill style={{objectFit: 'contain'}} /> : <span className="text-xs text-black">No Signature</span>}
                                </div>
                                {report.works?.[0]?.engineer && (
                                    <div className="pt-2 text-center mt-2">
                                        <p className="font-medium leading-none text-black">{(report.works[0].engineer.firstName + ' ' + (report.works[0].engineer.lastName || '')).trim()}</p>
                                        <p className="text-muted-foreground text-xs">{(report.works[0].engineer.specialization || 'Engineer').trim()}</p>
                                    </div>
                                )}
                            </div>
                            {(report.approvals || []).map((approval, index) => (
                                <div key={`pdf-approval-${index}`} className="flex flex-col items-center text-center text-sm w-1/3">
                                <h4 className="font-semibold mb-2 text-black">Client</h4>
                                <div className="relative w-48 h-24 mx-auto flex items-center justify-center">
                                    {approval.signature ? <Image src={approval.signature} alt={`Client Signature ${index + 1}`} fill style={{objectFit: 'contain'}} /> : <span className="text-xs text-black">No Signature</span>}
                                </div>
                                {(approval.name || approval.position) && (
                                    <div className="pt-2 text-center mt-2">
                                        <p className="font-medium leading-none text-black">{approval.name || ' '}</p>
                                        <p className="text-xs text-black">{approval.position || ' '}</p>
                                    </div>
                                )}
                                </div>
                            ))}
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

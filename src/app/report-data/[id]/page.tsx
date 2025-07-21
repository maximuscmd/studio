
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { type Report, type Attachment } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, FileText, Loader2, Camera, Download } from 'lucide-react';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import { Skeleton } from '@/components/ui/skeleton';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { useToast } from '@/hooks/use-toast';

// Helper function to chunk an array
function chunk<T>(array: T[], size: number): T[][] {
  const chunkedArr: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunkedArr.push(array.slice(i, i + size));
  }
  return chunkedArr;
}

export default function ReportPreviewPage() {
  const params = useParams();
  const { reports, loading } = useReports();
  const [report, setReport] = useState<Report | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSavingPdf, setIsSavingPdf] = useState(false);
  const canvasPreviewRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const reportId = Array.isArray(params.id) ? params.id[0] : params.id;

  useEffect(() => {
    const foundReport = reports.find(r => r.id === reportId);
    if (foundReport) {
      setReport(foundReport);
    }
  }, [reportId, reports]);

  const safeDate = (d: any) => {
    try {
      const date = d instanceof Date ? d : new Date(d);
      return isNaN(date.getTime()) ? new Date() : date;
    } catch {
      return new Date();
    }
  };

  const generatePreview = async (isForPdf = false) => {
    const container = document.getElementById('pdf-container');
    if (!container || (canvasPreviewRef.current && !isForPdf)) {
      // Don't regenerate preview if it's already there unless for PDF
    }
    
    if (!container || !report) return null;

    if(!isForPdf) {
      setIsGenerating(true);
      if(canvasPreviewRef.current) canvasPreviewRef.current.innerHTML = ''; // Clear previous preview
    }

    try {
        const A4_WIDTH_PX = 595;
        const A4_HEIGHT_PX = 842;
        const PADDING_PX = 40;
        const CONTENT_WIDTH = A4_WIDTH_PX - (PADDING_PX * 2);

        let allCanvases: HTMLCanvasElement[] = [];
        
        const addNewPage = () => {
          const newCanvas = document.createElement('canvas');
          newCanvas.width = A4_WIDTH_PX;
          newCanvas.height = A4_HEIGHT_PX;
          const ctx = newCanvas.getContext('2d');
          if (ctx) {
              ctx.fillStyle = 'white';
              ctx.fillRect(0, 0, A4_WIDTH_PX, A4_HEIGHT_PX);
          }
          allCanvases.push(newCanvas);
          return { canvas: newCanvas, yPos: PADDING_PX };
        };

        let { canvas: currentPageCanvas, yPos } = addNewPage();
        let ctx = currentPageCanvas.getContext('2d');
        if (!ctx) {
            setIsGenerating(false);
            return null;
        }

        const sections = Array.from(container.querySelectorAll('[data-section="true"]')) as HTMLElement[];

        for (const section of sections) {
            const sectionCanvas = await html2canvas(section, { scale: 3, useCORS: true, allowTaint: true, logging: false });
            const imgData = sectionCanvas.toDataURL('image/png');
            const imgWidth = sectionCanvas.width;
            const imgHeight = sectionCanvas.height;
            const ratio = imgWidth / CONTENT_WIDTH;
            const contentHeight = imgHeight / ratio;

            if (yPos + contentHeight > (A4_HEIGHT_PX - PADDING_PX)) {
                let newPageResult = addNewPage();
                currentPageCanvas = newPageResult.canvas;
                ctx = currentPageCanvas.getContext('2d')!;
                yPos = newPageResult.yPos;
            }
            
            const img = await new Promise<HTMLImageElement>(resolve => {
                const i = document.createElement('img');
                i.onload = () => resolve(i);
                i.src = imgData;
            });

            ctx.drawImage(img, PADDING_PX, yPos, CONTENT_WIDTH, contentHeight);
            
            yPos += contentHeight;
        }

        // Add footers and append to preview area
        const totalPages = allCanvases.length;
        const reportCodeText = report?.client?.code ? `${report.client.code}/${report.reportCode}` : report?.reportCode || '';
        
        allCanvases.forEach((canvas, index) => {
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.save();
                ctx.font = '10px Arial';
                ctx.fillStyle = '#666';
                ctx.textAlign = 'center';
                const footerText = `${reportCodeText} | Halaman ${index + 1} dari ${totalPages}`;
                ctx.fillText(footerText, A4_WIDTH_PX / 2, A4_HEIGHT_PX - 15);
                ctx.restore();
            }
            if (!isForPdf && canvasPreviewRef.current) {
              canvas.style.boxShadow = '0 0 10px rgba(0,0,0,0.1)';
              canvas.style.marginBottom = '1rem';
              canvas.style.width = '100%';
              canvas.style.height = 'auto';
              canvasPreviewRef.current.appendChild(canvas);
            }
        });
        
        return allCanvases;

    } catch (error) {
        console.error("Error generating content: ", error);
        toast({
            title: isForPdf ? "PDF Error" : "Preview Error",
            description: "An unexpected error occurred while generating the content.",
            variant: "destructive"
        });
        return null;
    } finally {
        if(!isForPdf) setIsGenerating(false);
    }
  };

  const handleSaveAsPdf = async () => {
    setIsSavingPdf(true);
    try {
      const canvases = await generatePreview(true);
      if (!canvases || canvases.length === 0) {
        toast({ title: "Error", description: "Could not generate PDF content.", variant: "destructive" });
        return;
      }
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      canvases.forEach((canvas, index) => {
        if (index > 0) {
          pdf.addPage();
        }
        const imgData = canvas.toDataURL('image/png');
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      });
      
      const fileName = `${reportCodeText.replace(/\//g, '-') || 'report'}.pdf`;
      pdf.save(fileName);

    } catch (error) {
      console.error("Error saving PDF:", error);
      toast({ title: "Error", description: "Failed to save the report as PDF.", variant: "destructive" });
    } finally {
      setIsSavingPdf(false);
    }
  }


  const renderLoadingSkeleton = () => (
      <main className="flex-1 p-4 sm:p-6 md:p-8 bg-background">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-4">
            <Skeleton className="h-10 w-10 rounded-md" />
            <Skeleton className="h-8 w-48" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-24" />
          </div>
        </div>
        <div className="max-w-4xl mx-auto my-8">
            <div className="p-8 shadow-lg">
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
  
  const reportCodeText = report?.client?.code ? `${report.client.code}/${report.reportCode}` : report?.reportCode || 'report';

  return (
    <>
      <main className="flex-1 flex flex-col p-4 sm:p-6 md:p-8 bg-gray-100 dark:bg-gray-900">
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
            <Button onClick={generatePreview} disabled={isGenerating || isSavingPdf}>
              {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Camera className="mr-2 h-4 w-4" />}
              {isGenerating ? 'Generating...' : 'Generate Preview'}
            </Button>
             <Button onClick={handleSaveAsPdf} disabled={isSavingPdf || isGenerating}>
              {isSavingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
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

        {(isGenerating) && (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Generating page preview, please wait...</p>
          </div>
        )}

        <div id="canvas-preview-area" ref={canvasPreviewRef} className="w-full max-w-4xl mx-auto my-8 flex flex-col items-center gap-4">
           {/* Canvases will be appended here */}
        </div>
        
      </main>

      {/* Hidden container for html2canvas to render */}
      <div id="pdf-container" style={{ position: 'fixed', opacity: 0, zIndex: -1, top: '0', left: '0', width: '210mm', fontFamily: 'sans-serif' }} className="bg-white text-black p-10">
          <div data-section="true" className="pb-4">
            <header className="flex flex-col items-start text-left space-y-4 pb-4">
                <h1 className="text-4xl font-semibold text-gray-800 font-headline">SOLNA</h1>
                <div className="w-full">
                    <h2 className="text-2xl font-bold">{report.title}</h2>
                    <p className="text-gray-500 text-sm">
                    {report.reportCode && <span>Report Code: {report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode}</span>}
                    {report.reportCode && report.date && <span className="mx-2">·</span>}
                    {report.date && <span>{format(safeDate(report.date), 'PPP')}</span>}
                    </p>
                </div>
            </header>
            <hr className="my-6" />
            <section className="grid grid-cols-2 gap-8 pt-4">
                <div className="space-y-4">
                    <h3 className="font-semibold text-lg">Client</h3>
                    <div className="text-sm">
                    <p className="font-medium">{report.clientName}</p>
                    {report.client && (
                        <div className="text-gray-600 text-xs space-y-1 mt-1">
                        {report.client.code && <p>Code: {report.client.code}</p>}
                        {report.client.email && <p>{report.client.email}</p>}
                        {report.client.phone && <p>{report.client.phone}</p>}
                        {report.client.address && <p>{report.client.address}</p>}
                        </div>
                    )}
                    </div>
                </div>
            </section>
          </div>
          
          {report.works?.map((work, workIndex) => (
              <React.Fragment key={`work-entry-${workIndex}`}>
                  <div data-section="true" className="pt-8 pb-4">
                    {workIndex > 0 && <hr className="my-6" />}
                    <div>
                    <div className="flex justify-between items-start">
                        <h3 className="font-semibold text-xl">Work Entry #{workIndex + 1}</h3>
                        {work.date && <p className="text-sm text-gray-500">{format(safeDate(work.date), 'PPP')}</p>}
                    </div>
                    <div className="grid grid-cols-2 gap-6 mt-4 text-sm">
                        <div className="space-y-1">
                            <h4 className="font-semibold">Engineer</h4>
                            <p className="font-medium">{work.engineer.firstName} {work.engineer.lastName || ''}</p>
                            {work.engineer.specialization && <p className="text-gray-600 text-xs">{work.engineer.specialization}</p>}
                        </div>
                        <div className="space-y-1">
                            <h4 className="font-semibold">Machine Details</h4>
                            <p className="font-medium">{work.machineName || 'N/A'}</p>
                        </div>
                    </div>
                    </div>
                  </div>

                  {work.activities?.map((activity, activityIndex) => (
                    <React.Fragment key={`activity-${activityIndex}`}>
                        <div data-section="true" className="mt-6 pb-4">
                          <div className="space-y-2">
                              <div className="flex justify-between items-center py-2">
                              <h4 className="font-semibold text-sm">Activity #{activityIndex+1}</h4>
                              <div className="grid grid-cols-3 gap-2 text-sm text-right">
                                  <div><p className="font-medium text-xs">Start</p><p>{activity.startTime || 'N/A'}</p></div>
                                  <div><p className="font-medium text-xs">End</p><p>{activity.endTime || 'N/A'}</p></div>
                                  <div><p className="font-medium text-xs">Total</p><p>{activity.totalTime || 'N/A'}</p></div>
                              </div>
                              </div>
                              <div className="p-4 text-xs min-h-[200px]"><p className="whitespace-pre-wrap">{activity.content || 'No content provided.'}</p></div>
                          </div>
                        </div>
                        {activity.attachments && activity.attachments.length > 0 &&
                            chunk(activity.attachments, 6).map((attachmentChunk, chunkIndex) => (
                                <div key={`chunk-${chunkIndex}`} data-section="true" className="pt-2 pb-4">
                                    {chunkIndex === 0 && <h5 className="font-semibold text-xs mb-2">Attachments:</h5>}
                                    <div className="grid grid-cols-3 gap-4">
                                        {attachmentChunk.map((att, attIndex) => (
                                            <div key={`preview-att-${chunkIndex}-${attIndex}`} className="flex flex-col gap-2 pb-4">
                                                {att.type.startsWith('image/') ? (
                                                    <Image crossOrigin="anonymous" src={att.url} alt={att.comment || att.name} width={150} height={150} className="object-cover w-full h-auto aspect-square" />
                                                ) : (
                                                    <div className="flex flex-col items-center justify-center p-4 h-full aspect-square">
                                                        <FileText className="w-12 h-12 text-gray-500" />
                                                    </div>
                                                )}
                                                {att.comment && <div className="text-xs text-center text-gray-500 whitespace-pre-wrap">{att.comment}</div>}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))
                        }
                    </React.Fragment>
                  ))}
              </React.Fragment>
          ))}

          {(report.signature || (report.approvals && report.approvals.length > 0)) && (
              <div data-section="true" className="pt-8 pb-4">
                  <div className="flex flex-col items-center text-center space-y-2 mb-8">
                      <h2 className="text-xl font-bold">Signature Authorization Page</h2>
                      <p className="text-sm text-gray-500">
                          Generated on: {new Date().toLocaleString()}
                      </p>
                       <p className="text-sm text-gray-500">
                          Report Code: {report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode}
                      </p>
                  </div>
                  <h3 className="font-semibold text-lg">Signatures</h3>
                  <div className="grid grid-cols-3 gap-8 mt-4">
                      <div className="flex flex-col items-center text-center text-xs">
                          <h4 className="font-semibold mb-2">Engineer</h4>
                          <div className="relative w-full h-20 mx-auto flex items-center justify-center">
                              {report.signature && <Image crossOrigin="anonymous" src={report.signature} alt="Engineer Signature" fill style={{objectFit: 'contain'}} />}
                          </div>
                          {report.works?.[0]?.engineer && (
                              <div className="pt-2 text-center mt-2 inline-block min-w-40">
                              <p className="font-medium leading-none">{(report.works[0].engineer.firstName + ' ' + (report.works[0].engineer.lastName || '')).trim()}</p>
                              <p className="text-gray-500">{(report.works[0].engineer.specialization || 'Engineer').trim()}</p>
                              </div>
                          )}
                      </div>
                      {(report.approvals || []).map((approval, index) => (
                          <div key={index} className="flex flex-col items-center text-center text-xs">
                          <h4 className="font-semibold mb-2">Client</h4>
                          <div className="relative w-full h-20 mx-auto flex items-center justify-center">
                              {approval.signature && (
                              <Image crossOrigin="anonymous" src={approval.signature} alt={`Client Signature ${index + 1}`} fill style={{objectFit: 'contain'}} />
                              )}
                          </div>
                          {(approval.name || approval.position) && (
                              <div className="pt-2 text-center mt-2 inline-block min-w-40">
                              <p className="font-medium leading-none">{approval.name || ' '}</p>
                              <p className="text-gray-500">{approval.position || ' '}</p>
                              </div>
                          )}
                          </div>
                      ))}
                  </div>
              </div>
          )}
      </div>
    </>
  );
}

    
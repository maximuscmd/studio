
'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { type Report } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, FileText, Download, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import { Skeleton } from '@/components/ui/skeleton';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function ReportPreviewPage() {
  const params = useParams();
  const { reports, loading } = useReports();
  const [report, setReport] = useState<Report | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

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
  
  const handleSaveAsPdf = async () => {
    const reportContent = document.getElementById('report-content');
    if (!reportContent) return;

    setIsGeneratingPdf(true);

    try {
      // Ensure all images are loaded before capturing
      const images = Array.from(reportContent.getElementsByTagName('img'));
      const imagePromises = images.map(img => {
        if (img.complete) return Promise.resolve();
        return new Promise<void>(resolve => {
          img.onload = () => resolve();
          img.onerror = () => resolve(); // Resolve even on error to not block PDF generation
        });
      });
      await Promise.all(imagePromises);

      // Add a small delay for any final rendering
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const canvas = await html2canvas(reportContent, {
        scale: 2,
        useCORS: true, // Important for external/data-URI images
        logging: false,
        onclone: (document) => {
            // This runs on the cloned document before rendering
            // You can apply styles here that only affect the PDF
        }
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
      });
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      const ratio = canvasWidth / canvasHeight;
      const imgWidth = pdfWidth;
      const imgHeight = imgWidth / ratio;
      
      let heightLeft = imgHeight;
      let position = 0;
      
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;
      
      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
      }
      
      const reportCode = report?.reportCode ? `${report.client?.code ? `${report.client.code}-` : ''}${report.reportCode}` : `report-${report?.id.substring(0, 8)}`;
      pdf.save(`${reportCode}.pdf`);

    } catch (error) {
      console.error("Error generating PDF: ", error);
      alert("Sorry, there was an error generating the PDF. Please try again.");
    } finally {
      setIsGeneratingPdf(false);
    }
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
            <Skeleton className="h-10 w-24" />
          </div>
        </div>
        <div className="p-8 border rounded-md">
            <Skeleton className="h-8 w-1/2 mb-4" />
            <Skeleton className="h-4 w-3/4 mb-8" />
            <Skeleton className="h-64 w-full" />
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
      <main className="flex-1 flex flex-col p-4 sm:p-6 md:p-8 bg-background">
        <header className="sticky top-0 bg-background/80 backdrop-blur-sm py-2 z-10 mb-4 flex items-center justify-between gap-4">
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
            <Button onClick={handleSaveAsPdf} disabled={isGeneratingPdf}>
              {isGeneratingPdf ? 
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 
                <Download className="mr-2 h-4 w-4" />
              }
              {isGeneratingPdf ? 'Generating...' : 'Save as PDF'}
            </Button>
            <Button asChild>
              <Link href={`/report-data/${report.id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </Link>
            </Button>
          </div>
        </header>

        <div className="border rounded-lg p-8 md:p-12" id="report-content">
            <header className="flex flex-col items-start text-left space-y-4 pb-4" style={{breakInside: 'avoid'}}>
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

            <section className="grid grid-cols-2 gap-8 pt-8" style={{breakInside: 'avoid'}}>
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Client Information</h3>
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

            {report.works?.map((work, index) => (
              <section key={`work-entry-${index}`} className="pt-8" style={{breakInside: 'avoid'}}>
                <hr className="my-6" />
                <div>
                  <div className="flex justify-between items-start">
                    <h3 className="font-semibold text-xl">Work Entry #{index + 1}</h3>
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
                    <div className="space-y-1 col-span-full">
                      <h4 className="font-semibold">Work Time</h4>
                      <div className="grid grid-cols-3 gap-2">
                        <div><p className="font-medium text-xs">Start</p><p>{work.startTime || 'N/A'}</p></div>
                        <div><p className="font-medium text-xs">End</p><p>{work.endTime || 'N/A'}</p></div>
                        <div><p className="font-medium text-xs">Total</p><p>{work.totalTime || 'N/A'}</p></div>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2 mt-4">
                    <h4 className="font-semibold text-sm">Activity/Work Description</h4>
                    <div className="bg-gray-50 p-4 rounded-md text-xs"><p className="whitespace-pre-wrap">{work.content || 'No content provided.'}</p></div>
                  </div>
                  {work.attachments && work.attachments.length > 0 && (
                    <div className="mt-4" style={{breakInside: 'avoid'}}>
                      <h4 className="font-semibold text-sm">Attachments</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
                        {work.attachments.map((att, attIndex) => (
                          <div key={`att-${index}-${attIndex}`} className="flex flex-col gap-2" style={{breakInside: 'avoid'}}>
                            {att.type.startsWith('image/') ? (
                              <Image crossOrigin="anonymous" src={att.url} alt={att.comment || att.name} width={200} height={200} className="object-cover w-full h-auto border rounded-md" />
                            ) : (
                              <div className="flex flex-col items-center justify-center bg-gray-200 border rounded-md p-4 h-full aspect-square">
                                <FileText className="w-12 h-12 text-gray-500" />
                              </div>
                            )}
                            {att.comment && <div className="text-xs text-center text-gray-500 whitespace-pre-wrap">{att.comment}</div>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            ))}
            
            {(report.signature || (report.approvals && report.approvals.length > 0)) && (
              <section className="pt-8" style={{breakInside: 'avoid'}}>
                <hr className="my-6"/>
                <h3 className="font-semibold text-lg">Signatures</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 mt-4">
                  {report.signature && (
                    <div className="text-center text-xs">
                      <h4 className="font-semibold mb-2">Engineer</h4>
                      <div className="relative w-40 h-20 mx-auto flex items-center justify-center">
                        <Image crossOrigin="anonymous" src={report.signature} alt="Engineer Signature" fill style={{objectFit: 'contain'}} />
                      </div>
                      {report.works?.[0]?.engineer && (
                        <div className="pt-2 text-center border-t mt-2 inline-block min-w-40">
                          <p className="font-medium leading-none">{(report.works[0].engineer.firstName + ' ' + (report.works[0].engineer.lastName || '')).trim()}</p>
                          <p className="text-gray-500">{(report.works[0].engineer.specialization || 'Engineer').trim()}</p>
                        </div>
                      )}
                    </div>
                  )}
                  {(report.approvals || []).map((approval, index) => (
                    <div key={index} className="text-center text-xs">
                      <h4 className="font-semibold mb-2">Approval #{index + 1}</h4>
                      <div className="relative w-40 h-20 mx-auto flex items-center justify-center">
                        {approval.signature && (
                          <Image crossOrigin="anonymous" src={approval.signature} alt={`Client Signature ${index + 1}`} fill style={{objectFit: 'contain'}} />
                        )}
                      </div>
                      {(approval.name || approval.position) && (
                        <div className="pt-2 text-center border-t mt-2 inline-block min-w-40">
                          <p className="font-medium leading-none">{approval.name || ' '}</p>
                          <p className="text-gray-500">{approval.position || ' '}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
        </div>
      </main>
    </>
  );
}

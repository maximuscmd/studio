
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
    const mainContentElement = document.getElementById('report-main-content');
    const signatureElement = document.getElementById('report-signature-content');
    if (!mainContentElement || !report) return;

    setIsGeneratingPdf(true);

    try {
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4',
        });
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();

        // 1. Process Main Content
        const mainCanvas = await html2canvas(mainContentElement, {
            scale: 2,
            useCORS: true,
            logging: false,
        });
        
        const mainImgData = mainCanvas.toDataURL('image/png');
        const mainImgHeight = mainCanvas.height * pdfWidth / mainCanvas.width;
        let mainHeightLeft = mainImgHeight;
        let position = 0;

        pdf.addImage(mainImgData, 'PNG', 0, position, pdfWidth, mainImgHeight);
        mainHeightLeft -= pdfHeight;

        while (mainHeightLeft > 0) {
            position = -mainHeightLeft;
            pdf.addPage();
            pdf.addImage(mainImgData, 'PNG', 0, position, pdfWidth, mainImgHeight);
            mainHeightLeft -= pdfHeight;
        }
        
        // 2. Process Signature Content
        const hasSignatureContent = signatureElement && (report.signature || (report.approvals && report.approvals.length > 0));
        if (hasSignatureContent) {
            const signatureCanvas = await html2canvas(signatureElement, {
                scale: 2,
                useCORS: true,
                logging: false,
            });
            const signatureImgData = signatureCanvas.toDataURL('image/png');
            const signatureImgHeight = signatureCanvas.height * pdfWidth / signatureCanvas.width;
            
            pdf.addPage();
            pdf.addImage(signatureImgData, 'PNG', 0, 0, pdfWidth, signatureImgHeight);
        }

        // 3. Add page numbers and report code to footer
        const pageCount = pdf.getNumberOfPages();
        const reportCodeString = report?.reportCode ? (report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode) : `report-${report?.id.substring(0, 8)}`;

        for (let i = 1; i <= pageCount; i++) {
            pdf.setPage(i);
            const footerText = `${reportCodeString} | Page ${i} of ${pageCount}`;
            
            pdf.setFontSize(8);
            const textWidth = pdf.getStringUnitWidth(footerText) * pdf.getFontSize() / pdf.internal.scaleFactor;
            const textX = (pdfWidth - textWidth) / 2;
            pdf.text(footerText, textX, pdfHeight - 10);
        }
        
        pdf.save(`${reportCodeString}.pdf`);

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
        <div className="max-w-4xl mx-auto my-8">
            <div className="p-8 border rounded-md bg-white shadow-lg">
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

        {/* Visible Preview Area */}
        <div className="max-w-4xl mx-auto my-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 md:p-12">
                {/* Header */}
                <header className="flex flex-col items-start text-left space-y-4 pb-4">
                    <h1 className="text-4xl font-semibold text-gray-800 dark:text-gray-100 font-headline">SOLNA</h1>
                    <div className="w-full">
                        <h2 className="text-2xl font-bold dark:text-white">{report.title}</h2>
                        <p className="text-gray-500 dark:text-gray-400 text-sm">
                        {report.reportCode && <span>Report Code: {report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode}</span>}
                        {report.reportCode && report.date && <span className="mx-2">·</span>}
                        {report.date && <span>{format(safeDate(report.date), 'PPP')}</span>}
                        </p>
                    </div>
                </header>

                {/* Client Info */}
                <section className="grid grid-cols-2 gap-8 pt-8">
                    <div className="space-y-4">
                        <h3 className="font-semibold text-lg dark:text-white">Client</h3>
                        <div className="text-sm">
                        <p className="font-medium dark:text-gray-200">{report.clientName}</p>
                        {report.client && (
                            <div className="text-gray-600 dark:text-gray-400 text-xs space-y-1 mt-1">
                            {report.client.code && <p>Code: {report.client.code}</p>}
                            {report.client.email && <p>{report.client.email}</p>}
                            {report.client.phone && <p>{report.client.phone}</p>}
                            {report.client.address && <p>{report.client.address}</p>}
                            </div>
                        )}
                        </div>
                    </div>
                </section>

                {/* Work Entries */}
                {report.works?.map((work, workIndex) => (
                    <section key={`work-entry-${workIndex}`} className="pt-8">
                        <hr className="my-6 border-gray-200 dark:border-gray-700" />
                        <div>
                        <div className="flex justify-between items-start">
                            <h3 className="font-semibold text-xl dark:text-white">Work Entry #{workIndex + 1}</h3>
                            {work.date && <p className="text-sm text-gray-500 dark:text-gray-400">{format(safeDate(work.date), 'PPP')}</p>}
                        </div>
                        <div className="grid grid-cols-2 gap-6 mt-4 text-sm">
                            <div className="space-y-1">
                                <h4 className="font-semibold dark:text-gray-200">Engineer</h4>
                                <p className="font-medium dark:text-gray-300">{work.engineer.firstName} {work.engineer.lastName || ''}</p>
                                {work.engineer.specialization && <p className="text-gray-600 dark:text-gray-400 text-xs">{work.engineer.specialization}</p>}
                            </div>
                            <div className="space-y-1">
                                <h4 className="font-semibold dark:text-gray-200">Machine Details</h4>
                                <p className="font-medium dark:text-gray-300">{work.machineName || 'N/A'}</p>
                            </div>
                        </div>

                        {work.activities?.map((activity, activityIndex) => (
                          <div key={`activity-${activityIndex}`} className="mt-6">
                            <div className="space-y-2">
                                <div className="flex justify-between items-center py-2 border-b">
                                <h4 className="font-semibold text-sm dark:text-gray-200">Activity #{activityIndex+1}</h4>
                                <div className="grid grid-cols-3 gap-2 text-sm text-right">
                                    <div><p className="font-medium text-xs dark:text-gray-300">Start</p><p className="dark:text-gray-400">{activity.startTime || 'N/A'}</p></div>
                                    <div><p className="font-medium text-xs dark:text-gray-300">End</p><p className="dark:text-gray-400">{activity.endTime || 'N/A'}</p></div>
                                    <div><p className="font-medium text-xs dark:text-gray-300">Total</p><p className="dark:text-gray-400">{activity.totalTime || 'N/A'}</p></div>
                                </div>
                                </div>
                                <div className="border p-4 rounded-md text-xs mt-2 min-h-[150px]"><p className="whitespace-pre-wrap dark:text-gray-300">{activity.content || 'No content provided.'}</p></div>
                                {activity.attachments && activity.attachments.length > 0 && (
                                <div className="pt-2">
                                    <h5 className="font-semibold text-xs dark:text-gray-200 mb-2">Attachments:</h5>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                    {activity.attachments.map((att, attIndex) => (
                                        <div key={`preview-att-${attIndex}`} className="flex flex-col gap-2">
                                        {att.type.startsWith('image/') ? (
                                        <Image crossOrigin="anonymous" src={att.url} alt={att.comment || att.name} width={200} height={200} className="object-cover w-full h-auto border rounded-md" />
                                        ) : (
                                        <div className="flex flex-col items-center justify-center border rounded-md p-4 h-full aspect-square">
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
                          </div>
                        ))}
                        </div>
                    </section>
                ))}

                {/* Signatures */}
                {(report.signature || (report.approvals && report.approvals.length > 0)) && (
                    <section className="pt-8" style={{pageBreakBefore: 'always', breakBefore: 'always'}}>
                        <hr className="my-6 border-gray-200 dark:border-gray-700"/>
                        <h3 className="font-semibold text-lg dark:text-white">Signatures</h3>
                        <div className="grid grid-cols-3 gap-8 mt-4">
                            <div className="flex flex-col items-center text-center text-xs">
                                <h4 className="font-semibold mb-2 dark:text-gray-200">Engineer</h4>
                                <div className="relative w-full h-20 mx-auto flex items-center justify-center">
                                    {report.signature && <Image crossOrigin="anonymous" src={report.signature} alt="Engineer Signature" fill style={{objectFit: 'contain'}} />}
                                </div>
                                {report.works?.[0]?.engineer && (
                                    <div className="pt-2 text-center border-t mt-2 inline-block min-w-40 dark:border-gray-600">
                                    <p className="font-medium leading-none dark:text-gray-200">{(report.works[0].engineer.firstName + ' ' + (report.works[0].engineer.lastName || '')).trim()}</p>
                                    <p className="text-gray-500 dark:text-gray-400">{(report.works[0].engineer.specialization || 'Engineer').trim()}</p>
                                    </div>
                                )}
                            </div>
                            {(report.approvals || []).map((approval, index) => (
                                <div key={index} className="flex flex-col items-center text-center text-xs">
                                <h4 className="font-semibold mb-2 dark:text-gray-200">Client</h4>
                                <div className="relative w-full h-20 mx-auto flex items-center justify-center">
                                    {approval.signature && (
                                    <Image crossOrigin="anonymous" src={approval.signature} alt={`Client Signature ${index + 1}`} fill style={{objectFit: 'contain'}} />
                                    )}
                                </div>
                                {(approval.name || approval.position) && (
                                    <div className="pt-2 text-center border-t mt-2 inline-block min-w-40 dark:border-gray-600">
                                    <p className="font-medium leading-none dark:text-gray-200">{approval.name || ' '}</p>
                                    <p className="text-gray-500 dark:text-gray-400">{approval.position || ' '}</p>
                                    </div>
                                )}
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
      </main>

      {/* Hidden content for PDF generation */}
      <div className="absolute -left-[9999px] top-auto w-[210mm] bg-white text-black overflow-hidden font-sans">
          <div id="report-main-content">
              <div className="p-[20mm]">
                  <div style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                      <header className="mb-8">
                        <h1 className="text-4xl font-semibold text-gray-800 font-headline">SOLNA</h1>
                        <div className="w-full mt-4">
                          <h2 className="text-2xl font-bold">{report.title}</h2>
                          <p className="text-gray-500 text-sm">
                            {report.reportCode && <span>Report Code: {report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode}</span>}
                            {report.reportCode && report.date && <span className="mx-2">·</span>}
                            {report.date && <span>{format(safeDate(report.date), 'PPP')}</span>}
                          </p>
                        </div>
                      </header>
                      <section>
                        <h3 className="font-semibold text-lg mb-2">Client</h3>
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
                      </section>
                  </div>

                  {report.works?.map((work, workIndex) => (
                    <div key={`pdf-work-entry-${workIndex}`} className="mb-6" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                      <hr className="my-6 border-gray-300" />
                      <div className="flex justify-between items-start mb-4">
                        <h3 className="font-semibold text-xl">Work Entry #{workIndex + 1}</h3>
                        {work.date && <p className="text-sm text-gray-500">{format(safeDate(work.date), 'PPP')}</p>}
                      </div>
                      <div className="grid grid-cols-2 gap-6 text-sm mb-4">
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
                      {work.activities?.map((activity, activityIndex) => (
                        <div key={`pdf-activity-${activityIndex}`} className="mb-6 mt-6" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                            <div style={{ breakInside: 'avoid' }}>
                                <div className="flex justify-between items-center py-2 border-b">
                                <h4 className="font-semibold text-sm">Activity #{activityIndex+1}</h4>
                                <div className="grid grid-cols-3 gap-2 text-sm text-right">
                                    <div><p className="font-medium text-xs">Start</p><p>{activity.startTime || 'N/A'}</p></div>
                                    <div><p className="font-medium text-xs">End</p><p>{activity.endTime || 'N/A'}</p></div>
                                    <div><p className="font-medium text-xs">Total</p><p>{activity.totalTime || 'N/A'}</p></div>
                                </div>
                                </div>
                                <div className="border p-4 rounded-md text-xs mt-2 min-h-[200px]"><p className="whitespace-pre-wrap">{activity.content || 'No content provided.'}</p></div>
                            </div>
                            {activity.attachments && activity.attachments.length > 0 && (
                            <div className="pt-4" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                                <h5 className="font-semibold text-xs mb-2">Attachments:</h5>
                                <div className="grid grid-cols-3 gap-4">
                                {activity.attachments.map((att, attIndex) => (
                                    <div key={`pdf-att-${attIndex}`} className="flex flex-col gap-2" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                                    <div className="relative w-full aspect-square border rounded-md">
                                        {att.type.startsWith('image/') ? (
                                            <Image crossOrigin="anonymous" src={att.url} alt={att.comment || att.name} fill className="object-contain p-1" />
                                        ) : (
                                            <div className="flex flex-col items-center justify-center h-full p-2">
                                            <FileText className="w-12 h-12 text-gray-500" />
                                            <p className="text-xs text-center mt-2 break-all">{att.name}</p>
                                            </div>
                                        )}
                                    </div>
                                    {att.comment && <div className="text-xs text-center text-gray-500 whitespace-pre-wrap">{att.comment}</div>}
                                    </div>
                                ))}
                                </div>
                            </div>
                            )}
                        </div>
                      ))}
                    </div>
                  ))}
              </div>
          </div>
          {(report.signature || (report.approvals && report.approvals.length > 0)) && (
            <div id="report-signature-content">
                <div className="p-[20mm]">
                    <div className="mb-8 text-center space-y-1">
                        <h2 className="text-xl font-bold">Signature Authorization Page</h2>
                         <p className="text-sm text-gray-600">
                            Report Code: {report?.reportCode ? (report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode) : `report-${report?.id.substring(0, 8)}`}
                        </p>
                        <p className="text-xs text-gray-500">
                            Generated on: {new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' })}
                        </p>
                    </div>
                    <h3 className="font-semibold text-lg mb-4">Signatures</h3>
                    <div className="grid grid-cols-3 gap-8">
                        <div className="flex flex-col items-center text-center text-xs">
                            <h4 className="font-semibold mb-2">Engineer</h4>
                            <div className="relative w-full h-24 mx-auto flex items-center justify-center">
                                {report.signature && <Image crossOrigin="anonymous" src={report.signature} alt="Engineer Signature" fill style={{objectFit: 'contain'}} />}
                            </div>
                            {report.works?.[0]?.engineer && (
                                <div className="pt-2 text-center border-t mt-2 inline-block min-w-40 border-gray-400">
                                    <p className="font-medium leading-none">{(report.works[0].engineer.firstName + ' ' + (report.works[0].engineer.lastName || '')).trim()}</p>
                                    <p className="text-gray-500">{(report.works[0].engineer.specialization || 'Engineer').trim()}</p>
                                </div>
                            )}
                        </div>
                        {(report.approvals || []).map((approval, index) => (
                            <div key={index} className="flex flex-col items-center text-center text-xs">
                                <h4 className="font-semibold mb-2">Client</h4>
                                <div className="relative w-full h-24 mx-auto flex items-center justify-center">
                                    {approval.signature && (
                                        <Image crossOrigin="anonymous" src={approval.signature} alt={`Client Signature ${index + 1}`} fill style={{objectFit: 'contain'}} />
                                    )}
                                </div>
                                {(approval.name || approval.position) && (
                                    <div className="pt-2 text-center border-t mt-2 inline-block min-w-40 border-gray-400">
                                        <p className="font-medium leading-none">{approval.name || ' '}</p>
                                        <p className="text-gray-500">{approval.position || ' '}</p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
          )}
      </div>
    </>
  );
}

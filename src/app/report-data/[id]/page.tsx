
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { type Report } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, FileText, Download, Loader2, File as FileIcon } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;

export default function ReportPreviewPage() {
  const params = useParams();
  const { reports } = useReports();
  const [report, setReport] = useState<Report | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(true);
  const printRef = useRef<HTMLDivElement>(null);

  const reportId = Array.isArray(params.id) ? params.id[0] : params.id;

  useEffect(() => {
    const foundReport = reports.find(r => r.id === reportId);
    if (foundReport) {
      setReport(foundReport);
    }
  }, [reportId, reports]);

  const safeDate = (d: any) => d instanceof Date ? d : new Date(d);

  const generatePdf = async () => {
    if (!printRef.current) return;
    setIsGenerating(true);

    const content = printRef.current;
    
    // Temporarily make the content visible for html2canvas
    content.style.display = 'block';
    
    try {
      const canvas = await html2canvas(content, {
        scale: 2,
        useCORS: true,
        logging: false,
      });
      
      const imgData = canvas.toDataURL('image/png');
      const imgWidth = A4_WIDTH_MM;
      const pageHeight = A4_HEIGHT_MM;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;

      const pdf = new jsPDF('p', 'mm', 'a4');
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      const pdfBlob = pdf.output('blob');
      const pdfObjectURL = URL.createObjectURL(pdfBlob);
      setPdfUrl(pdfObjectURL);
    } catch(error) {
        console.error("Error generating PDF", error);
    } finally {
        content.style.display = 'none'; // Hide it again
        setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (report) {
      // Delay generation slightly to ensure images are loaded
      const timer = setTimeout(() => generatePdf(), 500);
      return () => clearTimeout(timer);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report]);

  const handleDownload = () => {
    if (!pdfUrl || !report) return;
    const link = document.createElement('a');
    link.href = pdfUrl;
    const reportCode = report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode;
    link.download = `Report Code - ${reportCode || 'Service Report'}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  if (!report && !isGenerating) {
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
    <main className="flex-1 flex flex-col p-6 md:p-8 bg-muted/50">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/report-data">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to reports</span>
            </Link>
          </Button>
          <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Report Preview</h1>
        </div>
        <div className="flex gap-2">
           <Button onClick={handleDownload} disabled={isGenerating || !pdfUrl}>
            {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            {isGenerating ? 'Generating...' : 'Download PDF'}
          </Button>
          <Button asChild>
            <Link href={`/report-data/${report?.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
        </div>
      </div>
      
      <div className="flex-grow bg-background rounded-md shadow-inner flex items-center justify-center">
        {isGenerating && (
            <div className='text-center text-muted-foreground'>
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
                <p className='font-semibold'>Generating PDF Preview...</p>
                <p className='text-sm'>Please wait a moment.</p>
            </div>
        )}
        {!isGenerating && pdfUrl && (
          <iframe src={pdfUrl} className="w-full h-full border-0" title="Report Preview"></iframe>
        )}
         {!isGenerating && !pdfUrl && (
            <div className='text-center text-destructive-foreground bg-destructive p-8 rounded-md'>
                <p className='font-semibold'>Failed to generate PDF Preview.</p>
                <p className='text-sm'>There was an error creating the document.</p>
            </div>
        )}
      </div>

      {/* Hidden container for PDF generation */}
      <div ref={printRef} className="absolute -left-[9999px] top-0" style={{ width: `${A4_WIDTH_MM}mm`, display: 'none' }}>
        {report && (
            <div id="pdf-content" className="p-8 bg-white text-black" style={{fontFamily: 'Helvetica, Arial, sans-serif'}}>
              {/* Header */}
              <div className="flex flex-col items-start text-left space-y-4 pb-4">
                <h1 className="text-4xl font-semibold text-gray-800">SOLNA</h1>
                <div className="w-full">
                    <h2 className="text-2xl font-bold">{report.title}</h2>
                    <p className="text-gray-500">
                        {report.reportCode && <span>Report Code: {report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode}</span>}
                        {report.reportCode && report.date && <span className="mx-2">·</span>}
                        {report.date && <span>{format(safeDate(report.date), 'PPP')}</span>}
                    </p>
                </div>
              </div>
              {/* Client Info */}
              <div className="grid grid-cols-2 gap-8 pt-8">
                  <div className="space-y-4">
                      <h3 className="font-semibold text-xl">Client Information</h3>
                      <div className="pl-6 text-sm">
                          <p className="font-medium text-base">{report.clientName}</p>
                          {report.client && (
                              <div className="text-gray-600 text-sm">
                                  {report.client.code && <p>Code: {report.client.code}</p>}
                                  {report.client.email && <p>{report.client.email}</p>}
                                  {report.client.phone && <p>{report.client.phone}</p>}
                                  {report.client.address && <p>{report.client.address}</p>}
                              </div>
                          )}
                      </div>
                  </div>
              </div>
               {/* Work Entries */}
                {report.works?.map((work, index) => (
                    <div key={`work-entry-${index}`} className="break-inside-avoid">
                        <hr className="my-8" />
                        <div>
                            <div className="flex justify-between items-start">
                                <h3 className="font-semibold text-2xl">Work Entry #{index + 1}</h3>
                                {work.date && <p className="text-base text-gray-500">{format(safeDate(work.date), 'PPP')}</p>}
                            </div>
                            <div className="grid grid-cols-2 gap-6 mt-4">
                                <div className="space-y-2">
                                    <h4 className="font-semibold text-lg">Engineer</h4>
                                    <div className="pl-6 text-sm">
                                      <p className="font-medium text-base">{work.engineer.firstName} {work.engineer.lastName || ''}</p>
                                      {work.engineer.specialization && <p className="text-gray-600 text-sm">{work.engineer.specialization}</p>}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <h4 className="font-semibold text-lg">Machine Details</h4>
                                    <div className="pl-6 text-sm"><p className="font-medium text-base">{work.machineName || 'N/A'}</p></div>
                                </div>
                                <div className="space-y-2 col-span-full">
                                    <h4 className="font-semibold text-lg">Work Time</h4>
                                    <div className="pl-6 text-sm grid grid-cols-3 gap-2">
                                        <div><p className="font-medium text-base">Start</p><p className="text-gray-600">{work.startTime || 'N/A'}</p></div>
                                        <div><p className="font-medium text-base">End</p><p className="text-gray-600">{work.endTime || 'N/A'}</p></div>
                                        <div><p className="font-medium text-base">Total</p><p className="text-gray-600">{work.totalTime || 'N/A'}</p></div>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-2 mt-4">
                                <h4 className="font-semibold text-lg">Activity/Work Description</h4>
                                <div className="bg-gray-100 p-4 rounded-md"><p className="whitespace-pre-wrap text-sm">{work.content || 'No content provided.'}</p></div>
                            </div>
                            {work.attachments && work.attachments.length > 0 && (
                                <div className="mt-4 break-inside-avoid">
                                    <h4 className="font-semibold text-lg">Attachments</h4>
                                    <div className="grid grid-cols-3 gap-4 pt-2">
                                        {work.attachments.map((att, attIndex) => (
                                            <div key={`att-${index}-${attIndex}`} className="flex flex-col gap-2 break-inside-avoid">
                                                {att.type.startsWith('image/') ? (
                                                  // eslint-disable-next-line @next/next/no-img-element
                                                  <img src={att.url} alt={att.comment || att.name} crossOrigin="anonymous" className="object-cover w-full h-auto border rounded-md" />
                                                ) : (
                                                    <div className="flex flex-col items-center justify-center bg-gray-200 border rounded-md p-4 h-full aspect-square">
                                                        <FileIcon className="w-12 h-12 text-gray-500" />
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
                {/* Signatures Section */}
                {(report.signature || (report.approvals && report.approvals.length > 0)) && (
                    <div className="pt-8 break-before-page">
                        <hr/>
                        <h3 className="font-semibold text-xl mt-8">Signatures</h3>
                        <div className="grid grid-cols-3 gap-8 mt-4">
                            {report.signature && (
                                <div className="text-center">
                                    <h4 className="text-sm font-semibold mb-2">Engineer</h4>
                                    <div className="relative w-48 h-24 mx-auto flex items-center justify-center">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={report.signature} alt="Engineer Signature" crossOrigin="anonymous" className='object-contain w-full h-full'/>
                                    </div>
                                    {report.works?.[0]?.engineer && (
                                        <div className="pt-2 text-center border-t mt-2 inline-block min-w-40">
                                            <p className="font-medium leading-none">{(report.works[0].engineer.firstName + ' ' + (report.works[0].engineer.lastName || '')).trim()}</p>
                                            <p className="text-xs text-gray-500">{(report.works[0].engineer.specialization || 'Engineer').trim()}</p>
                                        </div>
                                    )}
                                </div>
                            )}
                           {(report.approvals || []).map((approval, index) => (
                              <div key={index} className="text-center">
                                <h4 className="text-sm font-semibold mb-2">Approval #{index + 1}</h4>
                                <div className="relative w-48 h-24 mx-auto flex items-center justify-center">
                                    {approval.signature && (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={approval.signature} alt={`Client Signature ${index + 1}`} crossOrigin="anonymous" className='object-contain w-full h-full'/>
                                    )}
                                </div>
                                {(approval.name || approval.position) && (
                                    <div className="pt-2 text-center border-t mt-2 inline-block min-w-40">
                                        <p className="font-medium leading-none">{approval.name || ' '}</p>
                                        <p className="text-xs text-gray-500">{approval.position || ' '}</p>
                                    </div>
                                )}
                              </div>
                           ))}
                        </div>
                    </div>
                )}
            </div>
        )}
      </div>

    </main>
  );
}

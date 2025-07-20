
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { type Report } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, FileText, Printer, File as FileIcon } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import { Skeleton } from '@/components/ui/skeleton';


const A4_WIDTH_PX = 794; // Approx 210mm at 96 DPI
const A4_HEIGHT_PX = 1123; // Approx 297mm at 96 DPI

const Page = React.forwardRef<HTMLDivElement, { children: React.ReactNode }>(({ children }, ref) => (
  <div ref={ref} className="bg-white shadow-lg my-4 mx-auto" style={{ width: `${A4_WIDTH_PX}px`, height: `${A4_HEIGHT_PX}px` }}>
    <div className="p-12" style={{fontFamily: 'Helvetica, Arial, sans-serif'}}>
       {children}
    </div>
  </div>
));
Page.displayName = 'Page';

export default function ReportPreviewPage() {
  const params = useParams();
  const { reports, loading } = useReports();
  const [report, setReport] = useState<Report | null>(null);
  const [pages, setPages] = useState<React.ReactNode[]>([]);
  const contentRef = useRef<HTMLDivElement>(null);
  
  const reportId = Array.isArray(params.id) ? params.id[0] : params.id;

  useEffect(() => {
    const foundReport = reports.find(r => r.id === reportId);
    if (foundReport) {
      setReport(foundReport);
    }
  }, [reportId, reports]);

  const safeDate = (d: any) => d instanceof Date ? d : new Date(d);

  const handlePrint = () => {
    const originalTitle = document.title;
    if(report) {
       const reportCode = report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode;
       document.title = `Report Code - ${reportCode}`;
    }
    window.print();
    document.title = originalTitle;
  };

  useEffect(() => {
    if (report && contentRef.current) {
        const content = contentRef.current;
        const pageHeight = A4_HEIGHT_PX - 96; // 1.25 inch margins (2 * 1.5 * 16 * 2)
        const totalHeight = content.scrollHeight;
        const pageCount = Math.ceil(totalHeight / pageHeight);

        const newPages = [];
        for (let i = 0; i < pageCount; i++) {
            newPages.push(
                <Page key={i}>
                    <div style={{ marginTop: `-${i * pageHeight}px` }}>
                        {renderReportContent()}
                    </div>
                </Page>
            );
        }
        setPages(newPages);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report]);

  const renderReportContent = () => (
    report && (
      <div id="print-content-source" className="text-black">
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
        {/* Client Info and First Work Entry Group */}
        <div className='print-section'>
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
            {/* First Work Entry */}
            {report.works?.[0] && (
                <div key={`work-entry-0`}>
                    <hr className="my-8" />
                    <div>
                        <div className="flex justify-between items-start">
                            <h3 className="font-semibold text-2xl">Work Entry #1</h3>
                            {report.works[0].date && <p className="text-base text-gray-500">{format(safeDate(report.works[0].date), 'PPP')}</p>}
                        </div>
                        <div className="grid grid-cols-2 gap-6 mt-4">
                            <div className="space-y-2">
                                <h4 className="font-semibold text-lg">Engineer</h4>
                                <div className="pl-6 text-sm">
                                  <p className="font-medium text-base">{report.works[0].engineer.firstName} {report.works[0].engineer.lastName || ''}</p>
                                  {report.works[0].engineer.specialization && <p className="text-gray-600 text-sm">{report.works[0].engineer.specialization}</p>}
                                </div>
                            </div>
                            <div className="space-y-2">
                                <h4 className="font-semibold text-lg">Machine Details</h4>
                                <div className="pl-6 text-sm"><p className="font-medium text-base">{report.works[0].machineName || 'N/A'}</p></div>
                            </div>
                            <div className="space-y-2 col-span-full">
                                <h4 className="font-semibold text-lg">Work Time</h4>
                                <div className="pl-6 text-sm grid grid-cols-3 gap-2">
                                    <div><p className="font-medium text-base">Start</p><p className="text-gray-600">{report.works[0].startTime || 'N/A'}</p></div>
                                    <div><p className="font-medium text-base">End</p><p className="text-gray-600">{report.works[0].endTime || 'N/A'}</p></div>
                                    <div><p className="font-medium text-base">Total</p><p className="text-gray-600">{report.works[0].totalTime || 'N/A'}</p></div>
                                </div>
                            </div>
                        </div>
                        <div className="space-y-2 mt-4">
                            <h4 className="font-semibold text-lg">Activity/Work Description</h4>
                            <div className="bg-gray-100 p-4 rounded-md"><p className="whitespace-pre-wrap text-sm">{report.works[0].content || 'No content provided.'}</p></div>
                        </div>
                        {report.works[0].attachments && report.works[0].attachments.length > 0 && (
                            <div className="mt-4 print-section">
                                <h4 className="font-semibold text-lg">Attachments</h4>
                                <div className="grid grid-cols-3 gap-4 pt-2">
                                    {report.works[0].attachments.map((att, attIndex) => (
                                        <div key={`att-0-${attIndex}`} className="flex flex-col gap-2 print-section">
                                            {att.type.startsWith('image/') ? (
                                              <Image src={att.url} alt={att.comment || att.name} width={200} height={200} className="object-cover w-full h-auto border rounded-md" />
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
            )}
        </div>

        {/* Subsequent Work Entries */}
        {report.works?.slice(1).map((work, index) => (
            <div key={`work-entry-${index + 1}`} className="print-section">
                <hr className="my-8" />
                <div>
                    <div className="flex justify-between items-start">
                        <h3 className="font-semibold text-2xl">Work Entry #{index + 2}</h3>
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
                        <div className="mt-4 print-section">
                            <h4 className="font-semibold text-lg">Attachments</h4>
                            <div className="grid grid-cols-3 gap-4 pt-2">
                                {work.attachments.map((att, attIndex) => (
                                    <div key={`att-${index + 1}-${attIndex}`} className="flex flex-col gap-2 print-section">
                                        {att.type.startsWith('image/') ? (
                                          <Image src={att.url} alt={att.comment || att.name} width={200} height={200} className="object-cover w-full h-auto border rounded-md" />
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
            <div className="print-section">
                <hr className="my-8"/>
                <h3 className="font-semibold text-xl mt-8">Signatures</h3>
                <div className="grid grid-cols-3 gap-8 mt-4">
                    {report.signature && (
                        <div className="text-center">
                            <h4 className="text-sm font-semibold mb-2">Engineer</h4>
                            <div className="relative w-48 h-24 mx-auto flex items-center justify-center">
                                <Image src={report.signature} alt="Engineer Signature" fill style={{objectFit: 'contain'}} />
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
                                <Image src={approval.signature} alt={`Client Signature ${index + 1}`} fill style={{objectFit: 'contain'}} />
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
    )
  );

  if (loading && !report) {
    return (
       <main className="flex-1 p-6 md:p-8 bg-muted/50">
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
        <div className="bg-white shadow-lg my-4 mx-auto p-12" style={{ width: `${A4_WIDTH_PX}px` }}>
            <Skeleton className="h-8 w-1/2 mb-4" />
            <Skeleton className="h-4 w-3/4 mb-8" />
            <Skeleton className="h-64 w-full" />
        </div>
      </main>
    );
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
    <main className="flex-1 flex flex-col p-6 md:p-8 bg-muted/50 print:bg-white print:p-0">
      <div className="flex items-center justify-between gap-4 mb-4 print:hidden">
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
           <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print / Save as PDF
          </Button>
          <Button asChild>
            <Link href={`/report-data/${report?.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
        </div>
      </div>
      
      {/* This is for calculating layout */}
      <div className="absolute -left-[9999px] top-0 opacity-0 overflow-hidden" style={{ width: `${A4_WIDTH_PX - 96}px` }} ref={contentRef}>
         {renderReportContent()}
      </div>
      
      {/* This is for display */}
      <div className="overflow-y-auto hidden print:block">
        {renderReportContent()}
      </div>
      <div className="overflow-y-auto print:hidden">
         {pages.length > 0 ? pages : <p>Generating preview...</p>}
      </div>

    </main>
    <style jsx global>{`
        @media print {
            body {
                background: white !important;
            }
            main {
                padding: 0 !important;
                margin: 0 !important;
                background: white !important;
            }
            .print-section {
                page-break-inside: avoid;
            }
        }
        @page {
            size: A4;
            margin: 1in;
        }
    `}</style>
    </>
  );
}

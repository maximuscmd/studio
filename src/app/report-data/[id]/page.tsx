
'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { type Report } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Printer, Pencil, Building, Calendar, Briefcase, FileText, HardHat, Clock, Paperclip, File as FileIcon, User } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { useReports } from '@/contexts/report-context';

export default function ReportPreviewPage() {
  const params = useParams();
  const { reports, loading } = useReports();
  const [report, setReport] = useState<Report | null>(null);

  const reportId = Array.isArray(params.id) ? params.id[0] : params.id;

  useEffect(() => {
    const foundReport = reports.find(r => r.id === reportId);
    if (foundReport) {
      setReport(foundReport);
    }
  }, [reportId, reports]);

  const handlePrint = () => {
    const originalTitle = document.title;
    if (report) {
      const reportCode = report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode;
      document.title = report.title ? `${report.title} (${reportCode})` : (reportCode || 'Service Report');
    }
    window.print();
    document.title = originalTitle;
  };

  const safeDate = (d: any) => d instanceof Date ? d : new Date(d);

  if (loading && !report) {
    return (
      <main className="flex-1 p-6 md:p-8 bg-muted/50">
        <div className="flex items-center gap-4 mb-8 print:hidden">
           <Skeleton className="h-10 w-10 rounded-md" />
           <Skeleton className="h-8 w-48" />
        </div>
        <div className="max-w-4xl mx-auto">
          <Skeleton className="w-full aspect-[1/1.414]"/>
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
  
  const firstWork = report.works?.[0];
  const otherWorks = report.works?.slice(1) || [];

  return (
    <main className="flex-1 p-6 md:p-8 bg-muted/50 print:bg-white print:p-0">
      <div className="flex items-center justify-between gap-4 mb-8 print:hidden">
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
           <Button variant="outline" onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Save as PDF
          </Button>
          <Button asChild>
            <Link href={`/report-data/${report.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
        </div>
      </div>
      
      <div id="print-area" className="max-w-4xl mx-auto bg-white shadow-lg print:shadow-none p-12 print:p-0 box-border">
          {/* Header & First Work Section */}
          <div className="print-section">
              <div className="flex flex-col items-start text-left space-y-4 pb-4">
                  <div className="flex items-center gap-3">
                      <h1 className="font-headline text-4xl font-semibold tracking-tight text-primary">SOLNA</h1>
                  </div>
                  <div className="w-full">
                      <h2 className="text-2xl font-bold">{report.title}</h2>
                      <p className="text-muted-foreground">
                          {report.reportCode && <span>Report Code: {report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode}</span>}
                          {report.reportCode && <span className="mx-2">·</span>}
                          <span>{format(safeDate(report.date), 'PPP')}</span>
                      </p>
                  </div>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-8 pt-8 print:grid-cols-2">
                  <div className="space-y-4">
                      <h3 className="font-semibold flex items-center gap-2 text-xl"><Building className="w-5 h-5 text-muted-foreground"/> Client Information</h3>
                      <div className="pl-6 text-sm">
                          <p className="font-medium text-foreground text-base">{report.clientName}</p>
                          {report.client && (
                              <div className="text-muted-foreground text-sm">
                                  {report.client.code && <p>Code: {report.client.code}</p>}
                                  {report.client.email && <p>{report.client.email}</p>}
                                  {report.client.phone && <p>{report.client.phone}</p>}
                                  {report.client.address && <p>{report.client.address}</p>}
                              </div>
                          )}
                      </div>
                  </div>
              </div>
              
              {firstWork && (
                 <div key="work-entry-0">
                    <Separator className="my-8 print:my-4" />
                    <div>
                        <div className="flex justify-between items-start">
                            <h3 className="font-semibold text-2xl">Work Entry #1</h3>
                            {firstWork.date && (
                                <div className="flex items-center gap-2 text-base text-muted-foreground">
                                <Calendar className="h-4 w-4" />
                                <span>{format(safeDate(firstWork.date), 'PPP')}</span>
                                </div>
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-6 mt-4 print:grid-cols-2">
                            <div className="space-y-2">
                                <h4 className="font-semibold flex items-center gap-2 text-lg"><Briefcase className="w-4 h-4 text-muted-foreground"/> Engineer</h4>
                                <div className="pl-6 text-sm">
                                {firstWork.engineer?.firstName ? (
                                    <>
                                        <p className="font-medium text-foreground text-base">{firstWork.engineer.firstName} {firstWork.engineer.lastName || ''}</p>
                                        {firstWork.engineer.specialization && <p className="text-muted-foreground text-sm">{firstWork.engineer.specialization}</p>}
                                    </>
                                ) : (
                                    <p className="text-muted-foreground">No engineer assigned.</p>
                                )}
                                </div>
                            </div>
                            <div className="space-y-2">
                                <h4 className="font-semibold flex items-center gap-2 text-lg"><HardHat className="w-4 h-4 text-muted-foreground"/> Machine Details</h4>
                                    <div className="pl-6 text-sm">
                                    <p className="font-medium text-foreground text-base">{firstWork.machineName || 'N/A'}</p>
                                </div>
                            </div>
                            {(firstWork.startTime || firstWork.endTime || firstWork.totalTime) && (
                                <div className="space-y-2 col-span-full">
                                    <h4 className="font-semibold flex items-center gap-2 text-lg"><Clock className="w-4 h-4 text-muted-foreground"/> Work Time</h4>
                                    <div className="pl-6 text-sm grid grid-cols-3 gap-2">
                                    <div>
                                        <p className="font-medium text-foreground text-base">Start</p>
                                        <p className="text-muted-foreground">{firstWork.startTime || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <p className="font-medium text-foreground text-base">End</p>
                                        <p className="text-muted-foreground">{firstWork.endTime || 'N/A'}</p>
                                    </div>
                                        <div>
                                        <p className="font-medium text-foreground text-base">Total</p>
                                        <p className="text-muted-foreground">{firstWork.totalTime || 'N/A'}</p>
                                    </div>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="space-y-2 mt-4 prose prose-sm dark:prose-invert max-w-none">
                            <h4 className="font-semibold text-lg">Activity/Work Description</h4>
                            <div className="bg-muted/50 p-4 rounded-md print:bg-white print:p-0">
                                <p className="whitespace-pre-wrap">{firstWork.content || 'No content provided.'}</p>
                            </div>
                        </div>
                        {firstWork.attachments && firstWork.attachments.length > 0 && (
                          <div className="mt-4 attachment-section">
                            <h4 className="font-semibold flex items-center gap-2 text-lg"><Paperclip className="w-4 h-4 text-muted-foreground"/> Attachments</h4>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 print:grid-cols-3">
                            {firstWork.attachments.map((att, attIndex) => (
                                <div key={`att-0-${attIndex}`} className="flex flex-col gap-2 attachment-item">
                                    {att.type.startsWith('image/') ? (
                                        <Image
                                            src={att.url}
                                            alt={att.comment || att.name}
                                            width={200}
                                            height={200}
                                            className="object-cover w-full h-auto border rounded-md"
                                        />
                                    ) : (
                                    <div className="flex flex-col items-center justify-center bg-muted border rounded-md p-4 h-full aspect-square">
                                        <FileIcon className="w-12 h-12 text-muted-foreground" />
                                    </div>
                                    )}
                                    {att.comment && <div className="text-xs text-center text-muted-foreground whitespace-pre-wrap">{att.comment}</div>}
                                </div>
                            ))}
                            </div>
                          </div>
                        )}
                    </div>
                 </div>
              )}
          </div>

          {/* Other Work Entries Section */}
          {otherWorks.map((work, index) => (
              <div key={`work-entry-${index + 1}`} className="print-section">
                  <Separator className="my-8 print:my-4" />
                  <div>
                      <div className="flex justify-between items-start">
                          <h3 className="font-semibold text-2xl">Work Entry #{index + 2}</h3>
                          {work.date && (
                              <div className="flex items-center gap-2 text-base text-muted-foreground">
                              <Calendar className="h-4 w-4" />
                              <span>{format(safeDate(work.date), 'PPP')}</span>
                              </div>
                          )}
                      </div>
                      <div className="grid grid-cols-2 gap-6 mt-4 print:grid-cols-2">
                          <div className="space-y-2">
                              <h4 className="font-semibold flex items-center gap-2 text-lg"><Briefcase className="w-4 h-4 text-muted-foreground"/> Engineer</h4>
                              <div className="pl-6 text-sm">
                              {work.engineer?.firstName ? (
                                  <>
                                      <p className="font-medium text-foreground text-base">{work.engineer.firstName} {work.engineer.lastName || ''}</p>
                                      {work.engineer.specialization && <p className="text-muted-foreground text-sm">{work.engineer.specialization}</p>}
                                  </>
                              ) : (
                                  <p className="text-muted-foreground">No engineer assigned.</p>
                              )}
                              </div>
                          </div>
                          <div className="space-y-2">
                              <h4 className="font-semibold flex items-center gap-2 text-lg"><HardHat className="w-4 h-4 text-muted-foreground"/> Machine Details</h4>
                                  <div className="pl-6 text-sm">
                                  <p className="font-medium text-foreground text-base">{work.machineName || 'N/A'}</p>
                              </div>
                          </div>
                          {(work.startTime || work.endTime || work.totalTime) && (
                              <div className="space-y-2 col-span-full">
                                  <h4 className="font-semibold flex items-center gap-2 text-lg"><Clock className="w-4 h-4 text-muted-foreground"/> Work Time</h4>
                                  <div className="pl-6 text-sm grid grid-cols-3 gap-2">
                                  <div>
                                      <p className="font-medium text-foreground text-base">Start</p>
                                      <p className="text-muted-foreground">{work.startTime || 'N/A'}</p>
                                  </div>
                                  <div>
                                      <p className="font-medium text-foreground text-base">End</p>
                                      <p className="text-muted-foreground">{work.endTime || 'N/A'}</p>
                                  </div>
                                      <div>
                                      <p className="font-medium text-foreground text-base">Total</p>
                                      <p className="text-muted-foreground">{work.totalTime || 'N/A'}</p>
                                  </div>
                                  </div>
                              </div>
                          )}
                      </div>
                      <div className="space-y-2 mt-4 prose prose-sm dark:prose-invert max-w-none">
                          <h4 className="font-semibold text-lg">Activity/Work Description</h4>
                          <div className="bg-muted/50 p-4 rounded-md print:bg-white print:p-0">
                              <p className="whitespace-pre-wrap">{work.content || 'No content provided.'}</p>
                          </div>
                      </div>
                      {work.attachments && work.attachments.length > 0 && (
                        <div className="mt-4 attachment-section">
                          <h4 className="font-semibold flex items-center gap-2 text-lg"><Paperclip className="w-4 h-4 text-muted-foreground"/> Attachments</h4>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 print:grid-cols-3">
                          {work.attachments.map((att, attIndex) => (
                              <div key={`att-${index + 1}-${attIndex}`} className="flex flex-col gap-2 attachment-item">
                                  {att.type.startsWith('image/') ? (
                                      <Image
                                          src={att.url}
                                          alt={att.comment || att.name}
                                          width={200}
                                          height={200}
                                          className="object-cover w-full h-auto border rounded-md"
                                      />
                                  ) : (
                                  <div className="flex flex-col items-center justify-center bg-muted border rounded-md p-4 h-full aspect-square">
                                      <FileIcon className="w-12 h-12 text-muted-foreground" />
                                  </div>
                                  )}
                                  {att.comment && <div className="text-xs text-center text-muted-foreground whitespace-pre-wrap">{att.comment}</div>}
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
              <div className="print-section pt-8 print:pt-4">
                  <Separator />
                  <h3 className="font-semibold text-left flex items-center gap-2 text-xl mt-8 print:mt-4">Signatures</h3>
                  <div className="grid grid-cols-3 gap-8 mt-4 print:grid-cols-3">
                      {report.signature && (
                          <div className="text-center signature-item">
                              <h4 className="text-sm font-semibold mb-2">Engineer</h4>
                              <div className="relative w-48 h-24 mx-auto flex items-center justify-center">
                                  <Image src={report.signature} alt="Engineer Signature" fill style={{objectFit: "contain"}} />
                              </div>
                              {report.works?.[0]?.engineer && (
                              <div className="pt-2 text-center border-t mt-2 inline-block min-w-40">
                                  <p className="font-medium leading-none">
                                      {(report.works[0].engineer.firstName + ' ' + (report.works[0].engineer.lastName || '')).trim()}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                      {(report.works[0].engineer.specialization || 'Engineer').trim()}
                                  </p>
                              </div>
                              )}
                          </div>
                      )}
                     {(report.approvals || []).map((approval, index) => (
                        <div key={index} className="text-center signature-item">
                          <h4 className="text-sm font-semibold mb-2">Approval #{index + 1}</h4>
                          <div className="relative w-48 h-24 mx-auto flex items-center justify-center">
                              {approval.signature && (
                                  <Image src={approval.signature} alt={`Client Signature ${index + 1}`} fill style={{objectFit: "contain"}} />
                              )}
                          </div>
                          {(approval.name || approval.position) && (
                              <div className="pt-2 text-center border-t mt-2 inline-block min-w-40">
                                  <p className="font-medium leading-none">{approval.name || ' '}</p>
                                  <p className="text-xs text-muted-foreground">{approval.position || ' '}</p>
                              </div>
                          )}
                        </div>
                     ))}
                  </div>
              </div>
          )}
      </div>
      <style jsx global>{`
        @media print {
            body {
                background: white;
            }
            main {
                padding: 0;
            }
            .print-section, .attachment-section, .signature-item, .attachment-item {
                page-break-inside: avoid;
            }
            .prose p {
                orphans: 3;
                widows: 3;
            }
            @page {
              size: A4;
              margin: 1.5cm;
            }
        }
      `}</style>
    </main>
  );
}

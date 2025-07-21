
'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { type Report } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, FileText, Building, Calendar, Mail, Phone, MapPin, Briefcase, HardHat, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';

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

  const safeDate = (d: any) => {
    try {
      const date = d instanceof Date ? d : new Date(d);
      return isNaN(date.getTime()) ? new Date() : date;
    } catch {
      return new Date();
    }
  };

  const reportCodeText = report?.client?.code ? `${report.client.code}/${report.reportCode}` : report?.reportCode || '';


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
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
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
                            <div className="mt-6">
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center bg-muted p-2 rounded-md">
                                        <h4 className="font-semibold text-sm">Activity #{activityIndex+1}</h4>
                                        <div className="grid grid-cols-3 gap-2 text-xs text-right text-muted-foreground">
                                            <div><p className="font-medium">Start</p><p className="text-foreground">{activity.startTime || 'N/A'}</p></div>
                                            <div><p className="font-medium">End</p><p className="text-foreground">{activity.endTime || 'N/A'}</p></div>
                                            <div><p className="font-medium">Total</p><p className="text-foreground">{activity.totalTime || 'N/A'}</p></div>
                                        </div>
                                    </div>
                                    <div className="p-4 border rounded-md text-sm min-h-[100px]"><p className="whitespace-pre-wrap">{activity.content || 'No content provided.'}</p></div>
                                </div>
                            </div>
                            {activity.attachments && activity.attachments.length > 0 && (
                                <div className="mt-4">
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
                                <div className="relative w-48 h-24 mx-auto flex items-center justify-center bg-muted rounded-md p-2 border">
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
                                <div className="relative w-48 h-24 mx-auto flex items-center justify-center bg-muted rounded-md p-2 border">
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
    </>
  );
}

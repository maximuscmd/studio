
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { type Report } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Printer, Pencil, Building, User, Calendar, Briefcase, FileText, HardHat, Clock, Paperclip, File as FileIcon } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { db } from '@/lib/firebase';
import { doc, getDoc, Timestamp } from 'firebase/firestore';

export default function ReportPreviewPage() {
  const params = useParams();
  const router = useRouter();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);

  const reportId = Array.isArray(params.id) ? params.id[0] : params.id;

  useEffect(() => {
    if (!reportId) {
        setLoading(false);
        return;
    }
    const fetchReport = async () => {
        try {
            const reportDocRef = doc(db, 'reports', reportId);
            const reportDoc = await getDoc(reportDocRef);
            if (reportDoc.exists()) {
                const data = reportDoc.data();
                setReport({
                    id: reportDoc.id,
                    ...data,
                    date: (data.date as Timestamp).toDate(),
                    works: data.works.map((work: any) => ({
                        ...work,
                        date: (work.date as Timestamp).toDate()
                    }))
                } as Report);
            } else {
              setReport(null);
            }
        } catch (error) {
            console.error("Error fetching report:", error);
            setReport(null);
        } finally {
            setLoading(false);
        }
    }
    fetchReport();
  }, [reportId]);

  const handlePrint = () => {
    window.print();
  };
  
  if (loading) {
    return (
      <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center gap-4 mb-8">
           <Skeleton className="h-10 w-10 rounded-md" />
           <Skeleton className="h-8 w-48" />
        </div>
        <Card className="print:shadow-none print:border-none">
            <CardHeader>
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-40 w-full" />
            </CardContent>
        </Card>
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

  const firstEngineer = report.works && report.works.length > 0 ? report.works[0].engineer : null;

  return (
    <main className="flex-1 p-6 md:p-8">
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
            Print
          </Button>
          <Button asChild>
            <Link href={`/report-data/${report.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
        </div>
      </div>

      <Card id="print-area" className="print:shadow-none print:border-none">
        <CardHeader className="flex-row items-start gap-4">
            <div className="bg-primary/10 p-3 rounded-md print:hidden">
                <FileText className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
                <CardTitle className="text-2xl">{report.title}</CardTitle>
                 <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                    {report.reportCode && <span>Report Code: {report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode}</span>}
                    <span>Report generated on {format(new Date(report.date), 'PPP')}</span>
                </CardDescription>
            </div>
        </CardHeader>
        <CardContent className="space-y-6">
            <Separator />
            <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                    <h3 className="font-semibold flex items-center gap-2"><Building className="w-4 h-4 text-muted-foreground"/> Client Information</h3>
                    <div className="pl-6 text-sm">
                        <p className="font-medium text-foreground">{report.clientName}</p>
                        {report.client && (
                            <div className="text-muted-foreground">
                                {report.client.code && <p>Code: {report.client.code}</p>}
                                {report.client.email && <p>{report.client.email}</p>}
                                {report.client.phone && <p>{report.client.phone}</p>}
                                {report.client.address && <p>{report.client.address}</p>}
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <Separator />
             {report.works && report.works.length > 0 && report.works.map((work, index) => (
                <div key={index} className="space-y-4">
                    <div className="flex justify-between items-start">
                      <h3 className="font-semibold text-lg">Work Entry #{index + 1}</h3>
                      {work.date && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          <span>{format(new Date(work.date), 'PPP')}</span>
                        </div>
                      )}
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                       <div className="space-y-2">
                           <h4 className="font-semibold flex items-center gap-2"><Briefcase className="w-4 h-4 text-muted-foreground"/> Engineer</h4>
                           <div className="pl-6 text-sm">
                            {work.engineer?.firstName ? (
                                <>
                                    <p className="font-medium text-foreground">{work.engineer.firstName} {work.engineer.lastName || ''}</p>
                                    {work.engineer.specialization && <p className="text-muted-foreground">{work.engineer.specialization}</p>}
                                </>
                            ) : (
                                <p className="text-muted-foreground">No engineer assigned.</p>
                            )}
                           </div>
                       </div>
                        <div className="space-y-2">
                            <h4 className="font-semibold flex items-center gap-2"><HardHat className="w-4 h-4 text-muted-foreground"/> Machine Details</h4>
                             <div className="pl-6 text-sm">
                                <p className="font-medium text-foreground">{work.machineName || 'N/A'}</p>
                            </div>
                        </div>
                         {(work.startTime || work.endTime || work.totalTime) && (
                            <div className="space-y-2">
                                <h4 className="font-semibold flex items-center gap-2"><Clock className="w-4 h-4 text-muted-foreground"/> Work Time</h4>
                                <div className="pl-6 text-sm grid grid-cols-3 gap-2">
                                <div>
                                    <p className="font-medium text-foreground">Start</p>
                                    <p className="text-muted-foreground">{work.startTime || 'N/A'}</p>
                                </div>
                                <div>
                                    <p className="font-medium text-foreground">End</p>
                                    <p className="text-muted-foreground">{work.endTime || 'N/A'}</p>
                                </div>
                                    <div>
                                    <p className="font-medium text-foreground">Total</p>
                                    <p className="text-muted-foreground">{work.totalTime || 'N/A'}</p>
                                </div>
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="space-y-2">
                        <h4 className="font-semibold">Activity/Work Description</h4>
                        <div className="prose prose-sm dark:prose-invert max-w-none bg-muted/50 p-4 rounded-md">
                        <p className="whitespace-pre-wrap">{work.content || 'No content provided.'}</p>
                        </div>
                    </div>
                    {work.attachments && work.attachments.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="font-semibold flex items-center gap-2"><Paperclip className="w-4 h-4 text-muted-foreground"/> Attachments</h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                          {work.attachments.map((att, attIndex) => {
                            const isImage = att.type.startsWith('image/');
                            return (
                              <a 
                                key={attIndex}
                                href={att.url} 
                                download={att.name}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group relative block w-full aspect-square border rounded-md overflow-hidden hover:shadow-md transition-shadow"
                              >
                                {isImage ? (
                                    <>
                                        <Image
                                            src={att.url}
                                            alt={att.name}
                                            fill
                                            className="object-cover"
                                        />
                                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </>
                                ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center bg-muted">
                                        <FileIcon className="w-12 h-12 text-muted-foreground" />
                                    </div>
                                )}
                                 <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs p-1.5 truncate">
                                    {att.name}
                                </div>
                              </a>
                            )
                          })}
                        </div>
                      </div>
                    )}
                    {index < report.works.length - 1 && <Separator className="my-8" />}
                </div>
             ))}
             {report.signature && (
                <>
                <Separator/>
                <div className="space-y-4 pt-4 text-center">
                    <h3 className="font-semibold text-left flex items-center gap-2">Signature</h3>
                    <div className="inline-block">
                        <div className="relative w-48 h-24">
                        <Image
                            src={report.signature}
                            alt="Signature"
                            layout="fill"
                            objectFit="contain"
                        />
                        </div>
                        {firstEngineer?.firstName && (
                        <div className="pt-2 text-center">
                            <p className="font-medium leading-none">
                                {(firstEngineer.firstName + ' ' + (firstEngineer.lastName || '')).trim()}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {(firstEngineer.specialization || 'Engineer').trim()}
                            </p>
                        </div>
                        )}
                    </div>
                </div>
                </>
            )}
        </CardContent>
      </Card>

      <style jsx global>{`
        @media print {
            body {
                background: white;
            }
            main {
                padding: 0;
            }
        }
      `}</style>
    </main>
  );
}

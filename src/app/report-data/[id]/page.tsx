
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { type Report } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Printer, Pencil, Building, Calendar, Briefcase, FileText, HardHat, Clock, Paperclip, File as FileIcon, Loader2 } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { useReports } from '@/contexts/report-context';
import Logo from '@/components/logo';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function ReportPreviewPage() {
  const params = useParams();
  const { reports, loading } = useReports();
  const [report, setReport] = useState<Report | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);

  const reportId = Array.isArray(params.id) ? params.id[0] : params.id;

  useEffect(() => {
    const foundReport = reports.find(r => r.id === reportId);
    if (foundReport) {
      setReport(foundReport);
    }
  }, [reportId, reports]);

  const handlePrint = async () => {
    if (!report) return;

    const printArea = document.getElementById('print-area');
    if (!printArea) return;

    setIsPrinting(true);

    try {
        const canvas = await html2canvas(printArea, {
            scale: 2, // Higher scale for better quality
            useCORS: true,
            onclone: (document) => {
                // This is a workaround to make sure styles are applied in html2canvas
                const printStyleNode = document.createElement('style');
                printStyleNode.innerHTML = `
                  #print-area {
                    background: white;
                    color: black;
                  }
                  .print-header {
                     display: flex !important;
                  }
                `;
                document.head.appendChild(printStyleNode);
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

        const reportCode = report.client?.code ? `${report.client.code}_${report.reportCode}` : report.reportCode;
        const fileName = `${reportCode || 'Service-Report'}.pdf`;

        pdf.save(fileName);
    } catch (error) {
        console.error("Error generating PDF:", error);
    } finally {
        setIsPrinting(false);
    }
  };
  
  if (loading && !report) {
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
  const safeDate = (d: any) => d instanceof Date ? d : new Date(d);

  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center justify-between gap-4 mb-8">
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
           <Button variant="outline" onClick={handlePrint} disabled={isPrinting}>
            {isPrinting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Printer className="mr-2 h-4 w-4" />}
            {isPrinting ? 'Generating PDF...' : 'Save as PDF'}
          </Button>
          <Button asChild>
            <Link href={`/report-data/${report.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto">
        <Card id="print-area" className="p-8">
          <CardHeader className="flex flex-col items-center text-center space-y-4 pb-4">
              <div className="print-header flex items-center gap-3">
                <Logo />
                <h1 className="font-headline text-4xl font-semibold tracking-tight text-primary">CS Insight</h1>
              </div>
              <div className="w-full">
                  <h2 className="text-2xl font-bold">{report.title}</h2>
                   <p className="text-muted-foreground">
                      {report.reportCode && <span>Report Code: {report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode}</span>}
                      {report.reportCode && <span className="mx-2">·</span>}
                      <span>{format(safeDate(report.date), 'PPP')}</span>
                  </p>
              </div>
          </CardHeader>
          <CardContent className="space-y-8">
              <Separator />
              <div className="grid md:grid-cols-2 gap-6">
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
              
               {report.works && report.works.length > 0 && report.works.map((work, index) => (
                  <div key={index} className="space-y-4 work-entry-print">
                      <Separator />
                      <div className="flex justify-between items-start pt-4">
                        <h3 className="font-semibold text-2xl">Work Entry #{index + 1}</h3>
                        {work.date && (
                          <div className="flex items-center gap-2 text-base text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            <span>{format(safeDate(work.date), 'PPP')}</span>
                          </div>
                        )}
                      </div>

                      <div className="grid md:grid-cols-2 gap-6">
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
                      <div className="space-y-2">
                          <h4 className="font-semibold text-lg">Activity/Work Description</h4>
                          <div className="prose prose-base dark:prose-invert max-w-none bg-muted/50 p-4 rounded-md">
                            <p className="whitespace-pre-wrap">{work.content || 'No content provided.'}</p>
                          </div>
                      </div>
                       {work.attachments && work.attachments.length > 0 && (
                          <div className="space-y-2 pt-2 attachments-appendix break-inside-avoid">
                              <h4 className="font-semibold flex items-center gap-2 text-lg"><Paperclip className="w-4 h-4 text-muted-foreground"/> Attachments</h4>
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-2">
                              {work.attachments.map((att, attIndex) => {
                                  const isImage = att.type.startsWith('image/');
                                  return (
                                  <div key={attIndex} className="attachment-print-item flex flex-col gap-2 break-inside-avoid">
                                      {isImage ? (
                                      <a href={att.url} target="_blank" rel="noopener noreferrer" className="block border rounded-md overflow-hidden">
                                          <Image
                                              src={att.url}
                                              alt={att.comment || att.name}
                                              width={300}
                                              height={300}
                                              className="object-cover w-full h-auto"
                                          />
                                      </a>
                                      ) : (
                                      <a href={att.url} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center justify-center bg-muted border rounded-md p-4 h-full">
                                          <FileIcon className="w-12 h-12 text-muted-foreground" />
                                      </a>
                                      )}
                                      <div className="text-xs text-center">
                                          {att.comment && <p className="text-muted-foreground whitespace-pre-wrap">{att.comment}</p>}
                                      </div>
                                  </div>
                                  )
                              })}
                              </div>
                          </div>
                      )}
                  </div>
               ))}

               {report.signature && (
                  <div className="pt-4 signature-print break-inside-avoid">
                      <Separator />
                      <h3 className="font-semibold text-left flex items-center gap-2 text-xl mt-4">Signature</h3>
                      <div className="inline-block mt-4 text-center w-full">
                          <div className="relative w-48 h-24 mx-auto">
                            <Image
                                src={report.signature}
                                alt="Signature"
                                fill
                                style={{objectFit: "contain"}}
                            />
                          </div>
                          {firstEngineer?.firstName && (
                          <div className="pt-2 text-center border-t mt-2 inline-block">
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
              )}
          </CardContent>
        </Card>
      </div>

      <style jsx global>{`
        .work-entry-print {
            page-break-inside: auto;
        }
        .prose, .attachments-appendix, .signature-print {
            break-inside: avoid;
        }
        .attachment-print-item {
            break-inside: avoid;
        }
        h3, h4 {
            page-break-after: avoid;
        }
      `}</style>
    </main>
  );
}


'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { type Report } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Printer, Pencil, Building, Calendar, Briefcase, FileText, HardHat, Clock, Paperclip, File as FileIcon, Loader2, UserCheck } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { useReports } from '@/contexts/report-context';
import Logo from '@/components/logo';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const A4_WIDTH_PX = 794; 
const A4_HEIGHT_PX = 1123;
const PAGE_PADDING_PX = 40;
const CONTENT_HEIGHT_PX = A4_HEIGHT_PX - (PAGE_PADDING_PX * 2);

const ReportPage = ({ children, pageNumber, totalPages }: { children: React.ReactNode[], pageNumber: number, totalPages: number }) => (
  <div className="w-[210mm] h-[297mm] mx-auto bg-white shadow-lg p-10 box-border flex flex-col mb-8 relative">
    <div className="flex-grow">
      {children.map((child, index) => (
        <div key={index} dangerouslySetInnerHTML={{ __html: (child as any).outerHTML }} />
      ))}
    </div>
    <div className="text-center text-xs text-muted-foreground pt-4">
      Page {pageNumber} of {totalPages}
    </div>
  </div>
);


export default function ReportPreviewPage() {
  const params = useParams();
  const { reports, loading } = useReports();
  const [report, setReport] = useState<Report | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [paginatedContent, setPaginatedContent] = useState<React.ReactNode[][]>([]);

  const stagingAreaRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);

  const reportId = Array.isArray(params.id) ? params.id[0] : params.id;

  useEffect(() => {
    const foundReport = reports.find(r => r.id === reportId);
    if (foundReport) {
      setReport(foundReport);
    }
  }, [reportId, reports]);

  const paginateContent = useCallback(async () => {
    if (!stagingAreaRef.current) return;

    // Wait for all images in the staging area to load
    const images = Array.from(stagingAreaRef.current.getElementsByTagName('img'));
    const imageLoadPromises = images.map(img => {
      if (img.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve(); // Resolve even on error to not block pagination
      });
    });
    await Promise.all(imageLoadPromises);
    
    // Slight delay to ensure layout is final after images load
    await new Promise(resolve => setTimeout(resolve, 50));


    const allPages: HTMLElement[][] = [];
    let currentPage: HTMLElement[] = [];
    let currentHeight = 0;
    
    const allNodes = Array.from(stagingAreaRef.current.children) as HTMLElement[];

    allNodes.forEach(node => {
      const nodeHeight = node.offsetHeight + (parseInt(getComputedStyle(node).marginTop) || 0) + (parseInt(getComputedStyle(node).marginBottom) || 0);
      
      if (currentHeight + nodeHeight > CONTENT_HEIGHT_PX && currentPage.length > 0) {
        allPages.push(currentPage);
        currentPage = [];
        currentHeight = 0;
      }
      
      currentPage.push(node);
      currentHeight += nodeHeight;
    });

    if (currentPage.length > 0) {
      allPages.push(currentPage);
    }

    setPaginatedContent(allPages);
  }, []);


  useEffect(() => {
    if (report && !loading) {
      const timer = setTimeout(paginateContent, 100);
      return () => clearTimeout(timer);
    }
  }, [report, loading, paginateContent]);

  const handlePrint = async () => {
    if (pageRefs.current.length === 0 || !report) return;
    setIsPrinting(true);

    const reportCode = report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode;
    const fileName = `${reportCode || 'Service-Report'}.pdf`;
    
    const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
    });
    
    try {
        for (let i = 0; i < pageRefs.current.length; i++) {
            const pageElement = pageRefs.current[i];
            if (pageElement) {
                const canvas = await html2canvas(pageElement, {
                    scale: 2,
                    useCORS: true,
                    logging: false,
                });
                
                const imgData = canvas.toDataURL('image/png');
                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = pdf.internal.pageSize.getHeight();
                
                if (i > 0) {
                    pdf.addPage();
                }
                pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            }
        }
        pdf.save(fileName);
    } catch(error) {
        console.error("Error generating PDF:", error);
    } finally {
        setIsPrinting(false);
    }
  };

  const safeDate = (d: any) => d instanceof Date ? d : new Date(d);

  if (loading || !report) {
    return (
      <main className="flex-1 p-6 md:p-8 bg-muted/50">
        <div className="flex items-center gap-4 mb-8">
           <Skeleton className="h-10 w-10 rounded-md" />
           <Skeleton className="h-8 w-48" />
        </div>
        <div className="max-w-4xl mx-auto">
          <Skeleton className="w-full h-[1122px]"/>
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

  const renderStagingContent = () => (
    <div ref={stagingAreaRef} className="absolute -left-[9999px] top-0 w-[210mm] p-10 box-border opacity-0 pointer-events-none">
        <div id="report-header-content">
            <div className="flex flex-col items-center text-center space-y-4 pb-4">
                <div className="flex items-center gap-3">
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
            </div>
            <Separator />
            <div className="grid md:grid-cols-2 gap-6 pt-8">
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
        </div>
        {report.works?.map((work, index) => (
            <React.Fragment key={`work-entry-${index}`}>
                <Separator key={`sep-${index}`} className="my-8" />
                <div key={`work-header-${index}`} style={{pageBreakInside: "avoid"}}>
                    <div className="flex justify-between items-start pt-4">
                        <h3 className="font-semibold text-2xl">Work Entry #{index + 1}</h3>
                        {work.date && (
                            <div className="flex items-center gap-2 text-base text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            <span>{format(safeDate(work.date), 'PPP')}</span>
                            </div>
                        )}
                    </div>
                </div>
                <div key={`work-details-${index}`} className="grid md:grid-cols-2 gap-6 mt-4" style={{pageBreakInside: "avoid"}}>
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
                <div key={`work-content-${index}`} className="space-y-2 mt-4 prose prose-sm dark:prose-invert max-w-none" style={{pageBreakInside: "avoid"}}>
                    <h4 className="font-semibold text-lg">Activity/Work Description</h4>
                    <div className="bg-muted/50 p-4 rounded-md">
                        <p className="whitespace-pre-wrap">{work.content || 'No content provided.'}</p>
                    </div>
                </div>
                {work.attachments && work.attachments.length > 0 && (
                  <>
                    <h4 key={`att-header-${index}`} className="font-semibold flex items-center gap-2 text-lg pt-4" style={{pageBreakAfter: "avoid"}}><Paperclip className="w-4 h-4 text-muted-foreground"/> Attachments</h4>
                    <div key={`att-grid-${index}`} className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
                    {work.attachments.map((att, attIndex) => (
                        <div key={`att-${index}-${attIndex}`} className="flex flex-col gap-2" style={{pageBreakInside: "avoid"}}>
                            {att.type.startsWith('image/') ? (
                                <img
                                    src={att.url}
                                    alt={att.comment || att.name}
                                    crossOrigin="anonymous"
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
                  </>
                )}
            </React.Fragment>
        ))}
        {(report.signature || (report.approvals && report.approvals.length > 0)) && (
            <div style={{pageBreakInside: "avoid"}}>
                <div className="pt-8">
                    <Separator />
                    <h3 className="font-semibold text-left flex items-center gap-2 text-xl mt-4">Signatures</h3>
                    <div className="grid grid-cols-2 gap-8 mt-4">
                        <div className="text-center">
                            <h4 className="text-sm font-semibold mb-2">Engineer</h4>
                            {report.signature ? (
                                <>
                                    <div className="relative w-48 h-24 mx-auto">
                                    <Image src={report.signature} alt="Engineer Signature" fill style={{objectFit: "contain"}} />
                                    </div>
                                    {report.works?.[0]?.engineer && (
                                    <div className="pt-2 text-center border-t mt-2 inline-block">
                                        <p className="font-medium leading-none">
                                            {(report.works[0].engineer.firstName + ' ' + (report.works[0].engineer.lastName || '')).trim()}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {(report.works[0].engineer.specialization || 'Engineer').trim()}
                                        </p>
                                    </div>
                                    )}
                                </>
                            ) : (<div className="h-24" />)}
                        </div>
                        <div className="text-center">
                           <h4 className="text-sm font-semibold mb-2">Client Approval</h4>
                            {(report.approvals && report.approvals.length > 0) ? (
                                <div className='flex flex-wrap justify-center gap-8'>
                                {report.approvals.map((approval, index) => (
                                    <div key={index}>
                                        {approval.signature ? (
                                            <>
                                                <div className="relative w-48 h-24 mx-auto">
                                                <Image src={approval.signature} alt={`Client Signature ${index + 1}`} fill style={{objectFit: "contain"}} />
                                                </div>
                                                {(approval.name || approval.position) && (
                                                <div className="pt-2 text-center border-t mt-2 inline-block">
                                                    {approval.name && <p className="font-medium leading-none">{approval.name}</p>}
                                                    {approval.position && <p className="text-xs text-muted-foreground">{approval.position}</p>}
                                                </div>
                                                )}
                                            </>
                                        ) : (<div className="h-24" />)}
                                    </div>
                                ))}
                                </div>
                            ) : (<div className="h-24" />)}
                        </div>
                    </div>
                </div>
            </div>
        )}
    </div>
  );

  return (
    <>
      <main className="flex-1 p-6 md:p-8 bg-muted/50">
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
            <Button variant="outline" onClick={handlePrint} disabled={isPrinting || paginatedContent.length === 0}>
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

        {/* This is hidden and used only for measuring content */}
        {renderStagingContent()}

        {/* This is the visible, paginated content */}
        {paginatedContent.length > 0 ? (
          paginatedContent.map((page, index) => (
            <div key={index} ref={el => pageRefs.current[index] = el}>
                <ReportPage pageNumber={index + 1} totalPages={paginatedContent.length}>
                    {page as React.ReactNode[]}
                </ReportPage>
            </div>
          ))
        ) : (
          // Show a skeleton while paginating
          <div className="max-w-4xl mx-auto">
            <Skeleton className="w-[210mm] h-[297mm]"/>
          </div>
        )}
      </main>
    </>
  );
}


'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { PlusCircle, Home, Building, Calendar, Briefcase, Eye, HardHat, Clock, Archive, Pencil, Trash2, Loader2, ArrowLeft, UserCircle } from 'lucide-react';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import type { Report } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import { useFolders } from '@/contexts/folder-context';

const safeFormatDate = (date: any) => {
    try {
        const d = date instanceof Date ? date : new Date(date);
        if (isNaN(d.getTime())) return 'Invalid date';
        return format(d, 'PPP');
    } catch {
        return 'No date';
    }
}

export function ReportCard({ report, isSelected, onSelectionChange, showAdminActions, isNew }: { report: Report; isSelected: boolean; onSelectionChange: (reportId: string, checked: boolean) => void; showAdminActions: boolean; isNew: boolean; }) {
    const { setReportArchived } = useReports();
    const { findOrCreateFolder } = useFolders();
    const { toast } = useToast();
    const [isArchiving, setIsArchiving] = useState(false);
    
    const handleArchive = async () => {
        setIsArchiving(true);
        try {
          const clientName = report.clientName;
          const machineName = report.works?.[0]?.machineName;

          let finalFolderId: string | null = null;
          
          if (clientName) {
             const companyFolderId = await findOrCreateFolder(clientName, null);
             if (machineName) {
                finalFolderId = await findOrCreateFolder(machineName, companyFolderId);
             } else {
                finalFolderId = companyFolderId;
             }
          }
          
          await setReportArchived(report.id, true, finalFolderId);
          toast({ title: 'Report Archived', description: `Report for "${report.clientName}" has been archived.` });
        } catch (error) {
           console.error("Error archiving report: ", error);
           toast({ title: 'Error', description: 'Failed to archive report.', variant: 'destructive' });
        } finally {
           setIsArchiving(false);
        }
    }
    
    const firstWork = report.works && report.works.length > 0 ? report.works[0] : null;
    
    return (
        <Card className={`flex flex-col relative hover:shadow-lg transition-shadow ${isSelected ? 'ring-2 ring-primary' : ''}`}>
           {showAdminActions && (
            <div className="absolute top-3 left-3 z-10">
                    <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) => onSelectionChange(report.id, !!checked)}
                        aria-label={`Select report ${report.title}`}
                        className="bg-background"
                    />
                </div>
           )}
          <CardHeader className={showAdminActions ? "pt-8" : "pt-6"}>
              <Link href={`/report-data/${report.id}`} className="hover:underline focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-lg p-1 -m-1">
              <CardTitle className="flex items-center gap-2">
                {isNew && <div className="h-2 w-2 rounded-full bg-primary" title="New update"></div>}
                {report.title || 'Report'}
              </CardTitle>
            </Link>
            {report.reportCode && <CardDescription>Report Code: {report.client?.code ? `${report.client.code}/${report.reportCode}` : report.reportCode}</CardDescription>}
          </CardHeader>
          <CardContent className="flex-grow space-y-4 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="h-4 w-4"/>
                <span>{safeFormatDate(report.date)}</span>
            </div>
              <div className="flex items-start gap-2">
                <Building className="h-4 w-4 mt-0.5 text-muted-foreground"/>
                <div>
                    <p className="font-semibold text-foreground">{report.clientName}</p>
                    {report.client && <p className="text-muted-foreground">{report.client.email || 'No email'}</p>}
                </div>
            </div>
              {firstWork?.machineName && (
                <div className="flex items-start gap-2">
                    <HardHat className="h-4 w-4 mt-0.5 text-muted-foreground"/>
                    <div>
                        <p className="font-semibold text-foreground">{firstWork.machineName}</p>
                    </div>
                </div>
            )}
            {firstWork && firstWork.engineer && (
                <div className="flex items-start gap-2">
                    <Briefcase className="h-4 w-4 mt-0.5 text-muted-foreground"/>
                      <div>
                        <p className="font-semibold text-foreground">{firstWork.engineer.firstName} {firstWork.engineer.lastName || ''}</p>
                        {firstWork.engineer.specialization && <p className="text-xs text-muted-foreground">{firstWork.engineer.specialization}</p>}
                    </div>
                </div>
            )}
          </CardContent>
           <CardFooter className="flex flex-wrap justify-end gap-2 !p-3 !pt-0 mt-4">
              <Button variant="outline" size="icon" asChild>
                <Link href={`/report-data/${report.id}`}>
                    <Eye className="h-4 w-4" />
                    <span className="sr-only">Preview</span>
                </Link>
              </Button>
              {showAdminActions && (
                <>
                    <Button variant="secondary" size="icon" asChild>
                        <Link href={`/report-data/${report.id}/edit`}>
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Edit</span>
                        </Link>
                    </Button>
                    <Button variant="secondary" size="icon" onClick={handleArchive} disabled={isArchiving}>
                        {isArchiving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
                        <span className="sr-only">Archive</span>
                    </Button>
                </>
              )}
           </CardFooter>
        </Card>
    );
}

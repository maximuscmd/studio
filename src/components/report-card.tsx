
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Building, Calendar, Briefcase, Eye, HardHat, Clock, Archive, Pencil, Trash2, Loader2, UserCircle, Signature, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import type { Approval, Report } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import { useFolders } from '@/contexts/folder-context';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { formatWhatsAppLink } from '@/lib/utils';
import { Copy } from 'lucide-react';
import { Badge } from '@/components/ui/badge';


const safeFormatDate = (date: any) => {
    try {
        const d = date instanceof Date ? date : new Date(date);
        if (isNaN(d.getTime())) return 'Invalid date';
        return format(d, 'PPP');
    } catch {
        return 'No date';
    }
}

const RequestSignatureDialog = ({ isOpen, onClose, report, onSignatureRequested }: { isOpen: boolean, onClose: () => void, report: Report, onSignatureRequested: () => void }) => {
    const unsignedApprovals = (report.approvals || [])
        .map((approval, index) => ({ ...approval, index }))
        .filter(a => !a.signature);
    
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Request Client Signatures</DialogTitle>
                    <DialogDescription>
                        A notification will be marked as sent for all required client contacts who have not yet signed.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-2 my-4">
                     <p className="text-sm font-semibold">The following contacts will be notified:</p>
                     <ul className="list-disc list-inside bg-muted p-3 rounded-md text-sm">
                        {unsignedApprovals.map((approval) => (
                           <li key={approval.index}>
                             {approval.name} ({approval.position || 'N/A'})
                           </li>
                        ))}
                     </ul>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button" variant="secondary">
                            Cancel
                        </Button>
                    </DialogClose>
                     <Button type="button" onClick={onSignatureRequested}>
                        Send Notifications
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};


export function ReportCard({ report, isSelected, onSelectionChange, showAdminActions, isNew }: { report: Report; isSelected: boolean; onSelectionChange: (reportId: string, checked: boolean) => void; showAdminActions: boolean; isNew: boolean; }) {
    const { setReportArchived, updateReport } = useReports();
    const { findOrCreateFolder } = useFolders();
    const { toast } = useToast();
    const [isArchiving, setIsArchiving] = useState(false);
    const [isSignatureRequestOpen, setIsSignatureRequestOpen] = useState(false);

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

    const handleSignatureRequested = async () => {
        if (!report.approvals) return;
        
        const newApprovals = report.approvals.map(approval => {
            if (!approval.signature) {
                return { ...approval, signatureRequestedAt: new Date() };
            }
            return approval;
        });

        try {
            await updateReport(report.id, { approvals: newApprovals });
            toast({ title: "Request Sent", description: `Signature requests have been sent.` });
        } catch (e) {
            toast({ title: "Error", description: "Could not update signature request status.", variant: "destructive" });
        } finally {
            setIsSignatureRequestOpen(false);
        }
    };
    
    const firstWork = report.works && report.works.length > 0 ? report.works[0] : null;

    const totalApprovals = report.approvals?.length || 0;
    const signedApprovals = report.approvals?.filter(a => !!a.signature) || [];
    const signedApprovalNames = signedApprovals.map(a => a.name).filter(Boolean);
    const isFullySigned = totalApprovals > 0 && signedApprovals.length === totalApprovals;
    
    const unsignedApprovals = report.approvals?.filter(a => !a.signature) || [];
    const isWaitingForAnySignature = unsignedApprovals.some(a => !!a.signatureRequestedAt);
    const canRequestAnySignature = showAdminActions && unsignedApprovals.length > 0 && !isWaitingForAnySignature;
    
    return (
      <>
        <RequestSignatureDialog 
            isOpen={isSignatureRequestOpen} 
            onClose={() => setIsSignatureRequestOpen(false)} 
            report={report} 
            onSignatureRequested={handleSignatureRequested}
        />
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
            <div className="pt-2">
                {isFullySigned ? (
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                        <CheckCircle2 className="mr-1 h-3 w-3" />
                        Fully Signed
                    </Badge>
                ) : signedApprovalNames.length > 0 ? (
                    <div className="text-xs text-muted-foreground">
                        Signed by: <span className="font-semibold text-foreground">{signedApprovalNames.join(', ')}</span>
                    </div>
                ) : isWaitingForAnySignature ? (
                    <Badge variant="outline">
                        <Clock className="mr-1 h-3 w-3" />
                        Waiting for Signature
                    </Badge>
                ) : null}
            </div>
          </CardContent>
           <CardFooter className="flex flex-wrap justify-between items-center gap-2 !p-3 !pt-0 mt-4">
              {canRequestAnySignature && (
                 <Button variant="link" size="sm" className="p-0 text-xs" onClick={() => setIsSignatureRequestOpen(true)}>
                    <Signature className="mr-1 h-3 w-3" />
                    Request Signature
                 </Button>
              )}
              <div className="flex justify-end gap-2 flex-grow">
                  <Button variant="outline" size="icon" asChild>
                    <Link href={`/report-data/${report.id}`}>
                        <Eye className="h-4 w-4" />
                        <span className="sr-only">Preview</span>
                    </Link>
                  </Button>
                  {showAdminActions && (
                    <>
                        {!isFullySigned && (
                             <Button variant="secondary" size="icon" asChild>
                                <Link href={`/report-data/${report.id}/edit`}>
                                    <Pencil className="h-4 w-4" />
                                    <span className="sr-only">Edit</span>
                                </Link>
                            </Button>
                        )}
                        <Button variant="secondary" size="icon" onClick={handleArchive} disabled={isArchiving}>
                            {isArchiving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
                            <span className="sr-only">Archive</span>
                        </Button>
                    </>
                  )}
              </div>
           </CardFooter>
        </Card>
      </>
    );
}

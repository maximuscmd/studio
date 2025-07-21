
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Building, Calendar, Briefcase, Eye, HardHat, Clock, Archive, Trash2, Loader2, RotateCw, Folder, FolderPlus } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import type { Report } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { useFolders } from '@/contexts/folder-context';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FolderDialog } from '@/components/folder-dialog';

const safeFormatDate = (date: any) => {
    try {
        const d = date instanceof Date ? date : new Date(date);
        if (isNaN(d.getTime())) return 'Invalid date';
        return format(d, 'PPP');
    } catch {
        return 'No date';
    }
}

const ArchivedReportCard = ({ report }: { report: Report }) => {
    const { deleteReport, setReportArchived, updateReport } = useReports();
    const { folders } = useFolders();
    const { toast } = useToast();
    const [isDeleting, setIsDeleting] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);
    
    const handleDelete = async () => {
      if (confirm(`Are you sure you want to permanently delete this report for ${report.clientName}? This action cannot be undone.`)) {
        setIsDeleting(true);
        try {
          await deleteReport(report.id);
          toast({ title: 'Report Deleted', description: `Report for "${report.clientName}" has been permanently deleted.` });
        } catch (error) {
           console.error("Error deleting report: ", error);
           toast({ title: 'Error', description: 'Failed to delete report.', variant: 'destructive' });
        }
      }
    };
    
    const handleRestore = async () => {
        setIsRestoring(true);
        try {
          await setReportArchived(report.id, false);
          toast({ title: 'Report Restored', description: `Report for "${report.clientName}" has been restored.` });
        } catch (error) {
           console.error("Error restoring report: ", error);
           toast({ title: 'Error', description: 'Failed to restore report.', variant: 'destructive' });
        }
    }

    const handleMoveToFolder = async (folderId: string | null) => {
      try {
        const updatedReport = { ...report, folderId: folderId ?? undefined };
        const { id, createdAt, updatedAt, isArchived, ...reportFormData } = updatedReport;
        await updateReport(id, reportFormData);
        toast({ title: 'Report Moved', description: `Report has been moved.` });
      } catch (error) {
        console.error("Error moving report: ", error);
        toast({ title: 'Error', description: 'Failed to move report.', variant: 'destructive' });
      }
    };
    
    const firstWork = report.works && report.works.length > 0 ? report.works[0] : null;
    
    return (
        <Card className="flex flex-col relative bg-muted/40 hover:bg-muted/60 transition-colors">
          <CardHeader>
            <Link href={`/report-data/${report.id}`} className="hover:underline">
              <CardTitle>{report.title || 'Report'}</CardTitle>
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
                    <p className="font-semibold text-foreground">{firstWork.machineName}</p>
                </div>
            )}
            {firstWork && firstWork.engineer && (
                <div className="flex items-start gap-2">
                    <Briefcase className="h-4 w-4 mt-0.5 text-muted-foreground"/>
                    <p className="font-semibold text-foreground">{firstWork.engineer.firstName} {firstWork.engineer.lastName || ''}</p>
                </div>
            )}
          </CardContent>
           <CardFooter className="flex flex-wrap justify-end gap-2 !p-3 !pt-0 mt-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Folder className="h-4 w-4 md:mr-2" />
                    <span className="hidden md:inline">Move</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onSelect={() => handleMoveToFolder(null)}>
                    (Unfiled)
                  </DropdownMenuItem>
                  {folders.filter(f => f.id !== report.folderId).map((folder) => (
                    <DropdownMenuItem key={folder.id} onSelect={() => handleMoveToFolder(folder.id)}>
                      {folder.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/report-data/${report.id}`}>
                    <Eye className="h-4 w-4 md:mr-2" />
                    <span className="hidden md:inline">Preview</span>
                </Link>
              </Button>
              <Button variant="secondary" size="sm" onClick={handleRestore} disabled={isRestoring}>
                 {isRestoring ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4 md:mr-2" />}
                 <span className="hidden md:inline">Restore</span>
              </Button>
              <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 md:mr-2" />}
                <span className="hidden md:inline">Delete</span>
              </Button>
           </CardFooter>
        </Card>
    );
}

export default function FolderDetailPage() {
  const params = useParams();
  const folderId = params.folderId as string;
  const { reports, loading: reportsLoading } = useReports();
  const { getFolderById, loading: foldersLoading } = useFolders();
  const [folder, setFolder] = useState<{ id: string; name: string } | null>(null);
  const [isFolderDialogOpen, setIsFolderDialogOpen] = useState(false);

  const loading = reportsLoading || foldersLoading;

  useEffect(() => {
    if (folderId && !foldersLoading) {
      const foundFolder = getFolderById(folderId);
      if (foundFolder) {
        setFolder(foundFolder);
      }
    }
  }, [folderId, getFolderById, foldersLoading]);

  const reportsInFolder = reports.filter(r => r.folderId === folderId);

  if (loading) {
    return (
      <main className="flex-1 p-6 md:p-8">
        <Skeleton className="h-8 w-64 mb-8" />
        <Card>
          <CardHeader><Skeleton className="h-6 w-48" /></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-64" />)}
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (!folder) {
    return (
      <main className="flex-1 p-6 md:p-8 flex flex-col items-center justify-center text-center">
        <Folder className="w-16 h-16 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Folder Not Found</h1>
        <p className="text-muted-foreground mb-4">The folder you are looking for does not exist.</p>
        <Button asChild>
          <Link href="/report-data/archive">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Archive
          </Link>
        </Button>
      </main>
    );
  }

  return (
    <>
      <FolderDialog isOpen={isFolderDialogOpen} onClose={() => setIsFolderDialogOpen(false)} />
      <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
                <Link href="/report-data/archive">
                  <ArrowLeft className="h-4 w-4" />
                  <span className="sr-only">Back to Archive</span>
                </Link>
            </Button>
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary flex items-center gap-2">
                <Folder className="h-8 w-8" />
                {folder.name}
            </h1>
          </div>
          <Button onClick={() => setIsFolderDialogOpen(true)}>
            <FolderPlus className="mr-2 h-4 w-4" />
            New Folder
          </Button>
        </div>

        <Card>
          <CardHeader>
              <CardTitle>Reports in "{folder.name}"</CardTitle>
              <CardDescription>
                  These reports are stored in this folder. You can move, restore, or delete them.
              </CardDescription>
          </CardHeader>
          <CardContent>
            {reportsInFolder.length === 0 ? (
              <div className="text-center py-12">
                  <Archive className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-medium">This Folder is Empty</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Move reports into this folder from the main archive page.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {reportsInFolder.map((report) => (
                    <ArchivedReportCard key={report.id} report={report} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </>
  );
}

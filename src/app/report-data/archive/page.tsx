
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Building, Calendar, Briefcase, Eye, HardHat, Clock, Archive, Trash2, Loader2, RotateCw, FolderPlus, Folder } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import type { Report } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { useFolders } from '@/contexts/folder-context';
import { FolderDialog } from '@/components/folder-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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

    const handleMoveToFolder = async (folderId: string) => {
      try {
        const updatedReport = { ...report, folderId: folderId };
        // The updateReport function expects ReportFormData, so we need to ensure the type matches
        // by removing properties not in ReportFormData.
        const { id, createdAt, updatedAt, isArchived, ...reportFormData } = updatedReport;
        await updateReport(id, reportFormData);
        toast({ title: 'Report Moved', description: `Report has been moved to the selected folder.` });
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
                  <Button variant="outline" size="sm" disabled={folders.length === 0}>
                    <Folder className="h-4 w-4 md:mr-2" />
                    <span className="hidden md:inline">Move</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {folders.map((folder) => (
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

const FolderCard = ({ folder }: { folder: {id: string, name: string} }) => {
  const router = useRouter();
  const { deleteFolder } = useFolders();
  const { reports } = useReports();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const reportCount = reports.filter(r => r.folderId === folder.id).length;

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation(); 
    e.preventDefault();
    if (confirm(`Are you sure you want to delete the folder "${folder.name}"? Reports inside will not be deleted.`)) {
      setIsDeleting(true);
      try {
        await deleteFolder(folder.id);
        toast({ title: 'Folder Deleted', description: `Folder "${folder.name}" has been successfully deleted.` });
      } catch (error) {
        console.error("Error deleting folder: ", error);
        toast({ title: 'Error', description: 'Failed to delete folder.', variant: 'destructive' });
      } finally {
        setIsDeleting(false);
      }
    }
  };

  return (
    <Card 
      className="flex flex-col relative hover:shadow-lg transition-shadow"
    >
      <Link href={`/report-data/archive/${folder.id}`} className="flex flex-col flex-grow cursor-pointer">
        <CardHeader className="flex-row items-center gap-4 space-y-0">
          <Folder className="w-8 h-8 text-primary" />
          <CardTitle>{folder.name}</CardTitle>
        </CardHeader>
        <CardContent className="flex-grow">
          <p className="text-sm text-muted-foreground">{reportCount} report(s)</p>
        </CardContent>
      </Link>
      <CardFooter className="flex justify-end !p-3 !pt-0 mt-4">
        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={handleDelete} disabled={isDeleting}>
          {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        </Button>
      </CardFooter>
    </Card>
  );
};


export default function ReportArchivePage() {
  const { reports, loading: reportsLoading } = useReports();
  const { folders, loading: foldersLoading } = useFolders();
  const [isFolderDialogOpen, setIsFolderDialogOpen] = useState(false);

  const loading = reportsLoading || foldersLoading;

  const renderLoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(6)].map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </CardContent>
           <CardFooter>
             <Skeleton className="h-8 w-full" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
  
  const archivedReports = reports.filter(r => r.isArchived);
  const reportsInFolders = archivedReports.filter(r => r.folderId);
  const reportsNotInFolders = archivedReports.filter(r => !r.folderId);

  return (
    <>
    <FolderDialog isOpen={isFolderDialogOpen} onClose={() => setIsFolderDialogOpen(false)} />
    <main className="flex-1 p-6 md:p-8">
       <div className="flex items-center justify-between gap-4 mb-8">
         <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
                <Link href="/report-data">
                  <ArrowLeft className="h-4 w-4" />
                  <span className="sr-only">Back to Reports</span>
                </Link>
            </Button>
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Report Data Archive</h1>
         </div>
         <Button onClick={() => setIsFolderDialogOpen(true)}>
            <FolderPlus className="mr-2 h-4 w-4" />
            New Folder
         </Button>
      </div>
      
      <div className="space-y-8">
        <Card>
          <CardHeader>
              <CardTitle>Archived Folders</CardTitle>
              <CardDescription>Organize your archived reports into folders.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading && folders.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(3)].map((_, i) => (
                  <Card key={i}>
                    <CardHeader className="flex-row items-center gap-4 space-y-0">
                      <Skeleton className="h-8 w-8 rounded-md" />
                      <Skeleton className="h-6 w-3/4" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-4 w-1/2" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : folders.length === 0 ? (
              <div className="text-center py-12">
                  <Folder className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-medium">No Folders Created</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Click "New Folder" to get started.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {folders.map((folder) => (
                    <FolderCard key={folder.id} folder={folder} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
              <CardTitle>Archived Reports</CardTitle>
              <CardDescription>These reports are archived and not in any folder. You can restore, delete, or move them into a folder.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading && reports.length === 0 ? (
              renderLoadingSkeleton()
            ) : reportsNotInFolders.length === 0 ? (
              <div className="text-center py-12">
                  <Archive className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-medium">No Unfiled Reports</h3>
                  <p className="mt-1 text-sm text-muted-foreground">All archived reports are in folders, or the archive is empty.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {reportsNotInFolders.map((report) => (
                    <ArchivedReportCard key={report.id} report={report} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
    </>
  );
}

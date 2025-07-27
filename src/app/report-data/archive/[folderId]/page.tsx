
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Building, Calendar, Briefcase, Eye, HardHat, Clock, Archive, Trash2, Loader2, RotateCw, Folder, FolderPlus } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { useReports } from '@/contexts/report-context';
import type { Report, Folder as FolderType } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { useFolders } from '@/contexts/folder-context';
import { FolderDialog } from '@/components/folder-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { ReportActions } from '@/components/report-actions';


const safeFormatDate = (date: any) => {
    try {
        const d = date instanceof Date ? date : new Date(date);
        if (isNaN(d.getTime())) return 'Invalid date';
        return format(d, 'PPP');
    } catch {
        return 'No date';
    }
}

const ArchivedReportCard = ({ report, isSelected, onSelectionChange }: { report: Report; isSelected: boolean; onSelectionChange: (id: string, checked: boolean) => void; }) => {
    const { deleteReport, setReportArchived } = useReports();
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
          await setReportArchived(report.id, false, null);
          toast({ title: 'Report Restored', description: `Report for "${report.clientName}" has been restored.` });
        } catch (error) {
           console.error("Error restoring report: ", error);
           toast({ title: 'Error', description: 'Failed to restore report.', variant: 'destructive' });
        }
    }

    const firstWork = report.works && report.works.length > 0 ? report.works[0] : null;
    
    return (
        <Card className={`flex flex-col relative bg-muted/40 hover:bg-muted/60 transition-colors ${isSelected ? 'ring-2 ring-primary' : ''}`}>
          <div className="absolute top-3 left-3 z-10">
            <Checkbox
              checked={isSelected}
              onCheckedChange={(checked) => onSelectionChange(report.id, !!checked)}
              aria-label={`Select report ${report.title}`}
              className="bg-background"
            />
          </div>
          <CardHeader className="pt-8">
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
              <Button variant="outline" size="icon" asChild>
                <Link href={`/report-data/${report.id}`}>
                    <Eye className="h-4 w-4" />
                    <span className="sr-only">Preview</span>
                </Link>
              </Button>
              <Button variant="secondary" size="icon" onClick={handleRestore} disabled={isRestoring}>
                 {isRestoring ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />}
                 <span className="sr-only">Restore</span>
              </Button>
              <Button variant="destructive" size="icon" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                <span className="sr-only">Delete</span>
              </Button>
           </CardFooter>
        </Card>
    );
}

const FolderCard = ({ folder, allFolders, allReports }: { folder: FolderType, allFolders: FolderType[], allReports: Report[] }) => {
  const { deleteFolder } = useFolders();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const directReportCount = useMemo(() => allReports.filter(r => r.folderId === folder.id).length, [allReports, folder.id]);
  const subfolders = useMemo(() => allFolders.filter(f => f.parentId === folder.id), [allFolders, folder.id]);

  const countReportsRecursive = (folderId: string): number => {
      let count = allReports.filter(r => r.folderId === folderId).length;
      const childFolders = allFolders.filter(f => f.parentId === folderId);
      for (const child of childFolders) {
          count += countReportsRecursive(child.id);
      }
      return count;
  };
  
  const totalSubfolderReportCount = useMemo(() => {
    return subfolders.reduce((acc, subfolder) => acc + countReportsRecursive(subfolder.id), 0);
  }, [subfolders, allFolders, allReports]);
  

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (confirm(`Are you sure you want to delete the folder "${folder.name}"? Reports inside will be moved to unfiled.`)) {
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
    <Card className="flex flex-col relative hover:shadow-lg transition-shadow">
      <Link href={`/report-data/archive/${folder.id}`} className="flex flex-col flex-grow cursor-pointer">
        <CardHeader className="flex-row items-center gap-4 space-y-0">
          <Folder className="w-8 h-8 text-primary" />
          <CardTitle>{folder.name}</CardTitle>
        </CardHeader>
        <CardContent className="flex-grow text-sm text-muted-foreground space-y-1">
          {directReportCount > 0 && <p>{directReportCount} report(s) here</p>}
          {subfolders.length > 0 && <p>{subfolders.length} subfolder(s)</p>}
          {totalSubfolderReportCount > 0 && <p>{totalSubfolderReportCount} report(s) in subfolders</p>}
          {directReportCount === 0 && subfolders.length === 0 && <p>Folder is empty</p>}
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


export default function FolderDetailPage() {
  const params = useParams();
  const folderId = params.folderId as string;
  const { reports, loading: reportsLoading } = useReports();
  const { folders, getFolderById, loading: foldersLoading } = useFolders();
  const [folder, setFolder] = useState<FolderType | null>(null);
  const [isFolderDialogOpen, setIsFolderDialogOpen] = useState(false);
  const [selectedReports, setSelectedReports] = useState<Report[]>([]);

  const loading = reportsLoading || foldersLoading;
  
  const handleSelectionChange = (reportId: string, checked: boolean) => {
    setSelectedReports(prev => {
        if (checked) {
            const reportToAdd = reports.find(r => r.id === reportId);
            return reportToAdd ? [...prev, reportToAdd] : prev;
        } else {
            return prev.filter(r => r.id !== reportId);
        }
    });
  };

  const clearSelection = () => setSelectedReports([]);

  useEffect(() => {
    if (folderId && !foldersLoading) {
      const foundFolder = getFolderById(folderId);
      if (foundFolder) {
        setFolder(foundFolder);
      }
    }
  }, [folderId, getFolderById, foldersLoading]);

  const reportsInFolder = reports.filter(r => r.folderId === folderId);
  const subfolders = folders.filter(f => f.parentId === folderId);
  const selectedReportIds = new Set(selectedReports.map(r => r.id));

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
      <FolderDialog isOpen={isFolderDialogOpen} onClose={() => setIsFolderDialogOpen(false)} parentId={folderId} />
      <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
                <Link href={folder.parentId ? `/report-data/archive/${folder.parentId}` : "/report-data/archive"}>
                  <ArrowLeft className="h-4 w-4" />
                  <span className="sr-only">Back</span>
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

        <div className="space-y-8">
            {subfolders.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Subfolders</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {subfolders.map((subfolder) => (
                                <FolderCard key={subfolder.id} folder={subfolder} allFolders={folders} allReports={reports} />
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            <Card>
              <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Reports in "{folder.name}"</CardTitle>
                      <CardDescription>
                          These reports are stored in this folder. You can move, restore, or delete them.
                      </CardDescription>
                    </div>
                    {selectedReports.length > 0 && (
                      <ReportActions 
                        selectedReports={selectedReports}
                        onActionComplete={clearSelection}
                        context="archived"
                      />
                    )}
                  </div>
              </CardHeader>
              <CardContent>
                {reportsInFolder.length === 0 && subfolders.length === 0 ? (
                  <div className="text-center py-12">
                      <Archive className="mx-auto h-12 w-12 text-muted-foreground" />
                      <h3 className="mt-4 text-lg font-medium">This Folder is Empty</h3>
                      <p className="mt-1 text-sm text-muted-foreground">Move reports or create a subfolder.</p>
                  </div>
                ) : reportsInFolder.length === 0 ? (
                    <div className="text-center py-12">
                         <p className="text-muted-foreground">No reports in this folder.</p>
                    </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {reportsInFolder.map((report) => (
                        <ArchivedReportCard 
                          key={report.id} 
                          report={report} 
                          isSelected={selectedReportIds.has(report.id)}
                          onSelectionChange={handleSelectionChange}
                        />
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


'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { ArrowLeft, FolderPlus, Folder, Trash2, Loader2, RotateCw } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useExpenseReports } from '@/contexts/expense-report-context';
import type { ExpenseReport, Folder as FolderType } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { useFolders } from '@/contexts/folder-context';
import { FolderDialog } from '@/components/folder-dialog';
import { ArchivedExpenseReportCard } from '@/components/archived-expense-report-card';
import { ExpenseReportActions } from '@/components/expense-report-actions';
import { Archive } from 'lucide-react';

const FolderCard = ({ folder, allFolders, allReports }: { folder: FolderType, allFolders: FolderType[], allReports: ExpenseReport[] }) => {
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
      <Link href={`/expense-report/archive/${folder.id}`} className="flex flex-col flex-grow cursor-pointer">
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


export default function ExpenseReportArchivePage() {
  const { reports, loading: reportsLoading } = useExpenseReports();
  const { folders, loading: foldersLoading } = useFolders();
  const [isFolderDialogOpen, setIsFolderDialogOpen] = useState(false);
  const [selectedReports, setSelectedReports] = useState<ExpenseReport[]>([]);
  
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
  const reportsNotInFolders = archivedReports.filter(r => !r.folderId);
  const rootFolders = folders.filter(f => !f.parentId);
  const selectedReportIds = new Set(selectedReports.map(r => r.id));

  return (
    <>
    <FolderDialog isOpen={isFolderDialogOpen} onClose={() => setIsFolderDialogOpen(false)} />
    <main className="flex-1 p-6 md:p-8">
       <div className="flex items-center justify-between gap-4 mb-8">
         <div className="flex items-center gap-4">
            <Link href="/expense-report/overview" passHref>
                <Button variant="outline" size="icon">
                  <ArrowLeft className="h-4 w-4" />
                  <span className="sr-only">Back to Expense Reports</span>
                </Button>
            </Link>
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Expense Report Archive</h1>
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
            ) : rootFolders.length === 0 ? (
              <div className="text-center py-12">
                  <Folder className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-medium">No Folders Created</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Click "New Folder" to get started.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {rootFolders.map((folder) => (
                    <FolderCard key={folder.id} folder={folder} allFolders={folders} allReports={archivedReports} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Unfiled Reports</CardTitle>
                <CardDescription>These reports are archived and not in any folder. You can restore, delete, or move them into a folder.</CardDescription>
              </div>
              {selectedReports.length > 0 && (
                <ExpenseReportActions
                  selectedReports={selectedReports}
                  onActionComplete={clearSelection}
                  context="archived"
                />
              )}
            </div>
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
                    <ArchivedExpenseReportCard 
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


'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Archive, Folder, FolderPlus, Trash2, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useExpenseReports } from '@/contexts/expense-report-context';
import type { ExpenseReport, Folder as FolderType } from '@/lib/schema';
import { useFolders } from '@/contexts/folder-context';
import { FolderDialog } from '@/components/folder-dialog';
import { ArchivedExpenseReportCard } from '@/components/archived-expense-report-card';
import { ExpenseReportActions } from '@/components/expense-report-actions';
import { useToast } from '@/hooks/use-toast';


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


export default function ExpenseFolderDetailPage() {
  const params = useParams();
  const folderId = params.folderId as string;
  const { reports, loading: reportsLoading } = useExpenseReports();
  const { folders, getFolderById, loading: foldersLoading } = useFolders();
  const [folder, setFolder] = useState<FolderType | null>(null);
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
          <Link href="/expense-report/archive">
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
                <Link href={folder.parentId ? `/expense-report/archive/${folder.parentId}` : "/expense-report/archive"}>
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
                      <ExpenseReportActions 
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

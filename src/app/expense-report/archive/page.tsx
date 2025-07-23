
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Eye, Archive, Trash2, Loader2, RotateCw, FolderPlus, Folder } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useExpenseReports } from '@/contexts/expense-report-context';
import type { ExpenseReport, Folder as FolderType } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { useFolders } from '@/contexts/folder-context';
import { FolderDialog } from '@/components/folder-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { ExpenseReportActions } from '@/components/expense-report-actions';
import { formatCurrency } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

const ArchivedReportCard = ({ report, isSelected, onSelectionChange }: { report: ExpenseReport; isSelected: boolean; onSelectionChange: (id: string, checked: boolean) => void; }) => {
    const { deleteReport, setReportArchived } = useExpenseReports();
    const { toast } = useToast();
    const [isDeleting, setIsDeleting] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);
    
    const handleDelete = async () => {
      if (confirm(`Are you sure you want to permanently delete this report: "${report.title}"? This action cannot be undone.`)) {
        setIsDeleting(true);
        try {
          await deleteReport(report.id);
          toast({ title: 'Report Deleted', description: `Report "${report.title}" has been permanently deleted.` });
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
          toast({ title: 'Report Restored', description: `Report "${report.title}" has been restored.` });
        } catch (error) {
           console.error("Error restoring report: ", error);
           toast({ title: 'Error', description: 'Failed to restore report.', variant: 'destructive' });
        }
    }
    
    const balance = report.transactions.reduce((acc, tx) => acc + (tx.type === 'credit' ? tx.amount : -tx.amount), 0);
    const currency = report.transactions.length > 0 ? report.transactions[0].currency : 'IDR';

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
            <Link href={`/expense-report/${report.id}`} className="hover:underline">
              <CardTitle>{report.title || 'Report'}</CardTitle>
            </Link>
            {report.reportId && <CardDescription>Report Code: {report.reportId}</CardDescription>}
          </CardHeader>
           <CardContent className="flex-grow space-y-4 text-sm">
             <div className="flex justify-between items-center pt-2 border-t">
                <span className="font-semibold">Balance</span>
                <Badge variant={balance >= 0 ? 'secondary' : 'destructive'} className="text-base font-bold">
                    {formatCurrency(balance, currency)}
                </Badge>
            </div>
          </CardContent>
           <CardFooter className="flex flex-wrap justify-end gap-2 !p-3 !pt-0 mt-4">
              <Button variant="outline" size="icon" asChild>
                <Link href={`/expense-report/${report.id}`}>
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

const FolderCard = ({ folder }: { folder: FolderType }) => {
  const { deleteFolder } = useFolders();
  const { reports } = useExpenseReports();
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
    <Card className="flex flex-col relative hover:shadow-lg transition-shadow">
      <Link href={`/expense-report/archive/${folder.id}`} className="flex flex-col flex-grow cursor-pointer">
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
            <Button variant="outline" size="icon" asChild>
                <Link href="/expense-report/overview">
                  <ArrowLeft className="h-4 w-4" />
                  <span className="sr-only">Back to Overview</span>
                </Link>
            </Button>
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
                    <FolderCard key={folder.id} folder={folder} />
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

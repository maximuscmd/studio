
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Loader2, Archive, Folder, RotateCw } from 'lucide-react';
import type { ExpenseReport } from '@/lib/schema';
import { useExpenseReports } from '@/contexts/expense-report-context';
import { MoveToFolderDialog } from '@/components/move-to-folder-dialog';

interface ExpenseReportActionsProps {
  selectedReports: ExpenseReport[];
  onActionComplete: () => void;
  context?: 'active' | 'archived';
}

export function ExpenseReportActions({ selectedReports, onActionComplete, context = 'active' }: ExpenseReportActionsProps) {
  const { toast } = useToast();
  const { deleteReports, setReportArchived, updateReport } = useExpenseReports();

  const [isLoading, setIsLoading] = useState(false);
  const [isMoveDialogOpen, setIsMoveDialogOpen] = useState(false);

  const handleAction = async (action: () => Promise<any>, messages: { title: string, description: string }) => {
    setIsLoading(true);
    try {
      await action();
      toast(messages);
      onActionComplete();
    } catch (error) {
      console.error(`Error during ${messages.title}:`, error);
      toast({ title: 'Error', description: `Failed to perform action.`, variant: 'destructive'});
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteSelected = () => {
    if (confirm(`Are you sure you want to delete ${selectedReports.length} selected report(s)? This action cannot be undone.`)) {
      handleAction(
        () => deleteReports(selectedReports.map(r => r.id)),
        { title: 'Reports Deleted', description: `${selectedReports.length} report(s) have been successfully deleted.` }
      );
    }
  };
  
  const handleArchiveSelected = () => {
    if (confirm(`Are you sure you want to archive ${selectedReports.length} selected report(s)?`)) {
        handleAction(
            () => Promise.all(selectedReports.map(r => setReportArchived(r.id, true))),
            { title: 'Reports Archived', description: `${selectedReports.length} report(s) have been successfully archived.` }
        );
    }
  };
  
  const handleRestoreSelected = () => {
     if (confirm(`Are you sure you want to restore ${selectedReports.length} selected report(s)?`)) {
        handleAction(
            () => Promise.all(selectedReports.map(r => setReportArchived(r.id, false))),
            { title: 'Reports Restored', description: `${selectedReports.length} report(s) have been successfully restored.` }
        );
    }
  };

  const handleMoveToFolder = (folderId: string | null) => {
    setIsMoveDialogOpen(false);
    handleAction(
        () => Promise.all(selectedReports.map(report => {
            const updatedReport = {
                ...report,
                isArchived: true,
                folderId: folderId ?? undefined,
            };
            return updateReport(report.id, updatedReport);
        })),
        { title: 'Reports Moved', description: `${selectedReports.length} report(s) have been moved.` }
    );
  };

  return (
    <>
      <MoveToFolderDialog
        isOpen={isMoveDialogOpen}
        onClose={() => setIsMoveDialogOpen(false)}
        onMove={handleMoveToFolder}
        isMoving={isLoading}
      />
      <div className="flex items-center gap-2">
        {context === 'archived' && (
            <>
                <Button variant="outline" onClick={() => setIsMoveDialogOpen(true)} disabled={isLoading || selectedReports.length === 0}>
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Folder className="mr-2 h-4 w-4" />}
                    Move ({selectedReports.length})
                </Button>
                <Button variant="secondary" onClick={handleRestoreSelected} disabled={isLoading || selectedReports.length === 0}>
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RotateCw className="mr-2 h-4 w-4" />}
                    Restore ({selectedReports.length})
                </Button>
            </>
        )}

         {context === 'active' && (
           <Button variant="outline" onClick={handleArchiveSelected} disabled={isLoading || selectedReports.length === 0}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Archive className="mr-2 h-4 w-4" />
            )}
            Archive ({selectedReports.length})
          </Button>
         )}

        <Button variant="destructive" onClick={handleDeleteSelected} disabled={isLoading || selectedReports.length === 0}>
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="mr-2 h-4 w-4" />
          )}
          Delete ({selectedReports.length})
        </Button>
      </div>
    </>
  );
}

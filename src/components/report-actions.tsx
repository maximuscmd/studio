
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Loader2, Archive, RotateCw, Folder } from 'lucide-react';
import type { Report } from '@/lib/schema';
import { useReports } from '@/contexts/report-context';
import { useFolders } from '@/contexts/folder-context';
import { MoveToFolderDialog } from './move-to-folder-dialog';


interface ReportActionsProps {
  selectedReports: Report[];
  onActionComplete: () => void;
  context?: 'active' | 'archived';
}

export function ReportActions({ selectedReports, onActionComplete, context = 'active' }: ReportActionsProps) {
  const { toast } = useToast();
  const { deleteReports, setReportArchived, updateReport } = useReports();
  const { findOrCreateFolder } = useFolders();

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

  const handleDeleteSelected = async () => {
    if (confirm(`Are you sure you want to delete ${selectedReports.length} selected report(s)? This action is permanent.`)) {
      handleAction(
        () => deleteReports(selectedReports.map(r => r.id)),
        { title: 'Reports Deleted', description: `${selectedReports.length} report(s) have been successfully deleted.` }
      );
    }
  };
  
  const handleArchiveSelected = async () => {
    if (confirm(`Are you sure you want to archive ${selectedReports.length} selected report(s)?`)) {
       setIsLoading(true);
       try {
         for (const report of selectedReports) {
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
         }
         toast({ title: 'Reports Archived', description: `${selectedReports.length} report(s) have been successfully archived.` });
         onActionComplete();
       } catch (error) {
         console.error(`Error during archiving:`, error);
         toast({ title: 'Error', description: `Failed to archive reports.`, variant: 'destructive'});
       } finally {
         setIsLoading(false);
       }
    }
  };
  
  const handleRestoreSelected = () => {
     if (confirm(`Are you sure you want to restore ${selectedReports.length} selected report(s)?`)) {
        handleAction(
            () => Promise.all(selectedReports.map(r => setReportArchived(r.id, false, null))),
            { title: 'Reports Restored', description: `${selectedReports.length} report(s) have been successfully restored.` }
        );
    }
  };

  const handleMoveToFolder = (folderId: string | null) => {
    setIsMoveDialogOpen(false);
    handleAction(
        () => Promise.all(selectedReports.map(report => {
            return updateReport(report.id, {
                folderId: folderId ?? undefined,
            });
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
         {context === 'active' && (
           <Button variant="default" onClick={handleArchiveSelected} disabled={isLoading || selectedReports.length === 0}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Archive className="mr-2 h-4 w-4" />
            )}
            Archive ({selectedReports.length})
          </Button>
         )}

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


'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Loader2, Archive, Folder } from 'lucide-react';
import type { Report, ReportFormData } from '@/lib/schema';
import { useReports } from '@/contexts/report-context';
import { useFolders } from '@/contexts/folder-context';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

interface ReportActionsProps {
  selectedReports: Report[];
  onActionComplete: () => void;
}

export function ReportActions({ selectedReports, onActionComplete }: ReportActionsProps) {
  const { toast } = useToast();
  const { deleteReports, updateReport, setReportArchived } = useReports();
  const { folders, loading: foldersLoading } = useFolders();

  const [isDeleting, setIsDeleting] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isMoving, setIsMoving] = useState(false);

  const handleDeleteSelected = async () => {
    if (confirm(`Are you sure you want to delete ${selectedReports.length} selected report(s)?`)) {
      setIsDeleting(true);
      try {
        const reportIds = selectedReports.map(r => r.id);
        await deleteReports(reportIds);
        
        toast({
          title: 'Reports Deleted',
          description: `${selectedReports.length} report(s) have been successfully deleted.`,
        });
        onActionComplete();

      } catch (error) {
        console.error("Error deleting reports: ", error);
      } finally {
        setIsDeleting(false);
      }
    }
  };
  
  const handleArchiveSelected = async () => {
    if (confirm(`Are you sure you want to archive ${selectedReports.length} selected report(s)?`)) {
      setIsArchiving(true);
      try {
        const archivePromises = selectedReports.map(r => setReportArchived(r.id, true));
        await Promise.all(archivePromises);
        
        toast({
          title: 'Reports Archived',
          description: `${selectedReports.length} report(s) have been successfully archived.`,
        });
        onActionComplete();

      } catch (error) {
        console.error("Error archiving reports: ", error);
      } finally {
        setIsArchiving(false);
      }
    }
  };

  const handleMoveToFolder = async (folderId: string | null) => {
    setIsMoving(true);
    try {
        const movePromises = selectedReports.map(report => {
            const updatedReport = {
                ...report,
                isArchived: true,
                folderId: folderId ?? undefined,
            };
            const { id, createdAt, updatedAt, ...reportFormData } = updatedReport;
            return updateReport(id, reportFormData as ReportFormData);
        });
        await Promise.all(movePromises);
        toast({
            title: 'Reports Moved',
            description: `${selectedReports.length} report(s) have been moved to the selected folder.`,
        });
        onActionComplete();
    } catch (error) {
        console.error("Error moving reports: ", error);
        toast({ title: 'Error', description: 'Failed to move reports.', variant: 'destructive' });
    } finally {
        setIsMoving(false);
    }
  };


  return (
    <div className="flex items-center gap-2">
       <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" disabled={isMoving || selectedReports.length === 0}>
             {isMoving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Folder className="mr-2 h-4 w-4" />}
             Move ({selectedReports.length})
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>Move to Folder</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {foldersLoading ? (
             <DropdownMenuItem disabled>Loading folders...</DropdownMenuItem>
          ) : (
            <>
              <DropdownMenuItem onSelect={() => handleMoveToFolder(null)}>(Unfiled)</DropdownMenuItem>
              {folders.map((folder) => (
                <DropdownMenuItem key={folder.id} onSelect={() => handleMoveToFolder(folder.id)}>
                  {folder.name}
                </DropdownMenuItem>
              ))}
            </>
          )}
        </DropdownMenuContent>
       </DropdownMenu>

       <Button variant="outline" onClick={handleArchiveSelected} disabled={isArchiving || selectedReports.length === 0}>
        {isArchiving ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Archive className="mr-2 h-4 w-4" />
        )}
        Archive ({selectedReports.length})
      </Button>

      <Button variant="destructive" onClick={handleDeleteSelected} disabled={isDeleting || selectedReports.length === 0}>
        {isDeleting ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="mr-2 h-4 w-4" />
        )}
        Delete ({selectedReports.length})
      </Button>
    </div>
  );
}

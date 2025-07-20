
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Loader2, Archive } from 'lucide-react';
import type { Report } from '@/lib/schema';
import { useReports } from '@/contexts/report-context';

interface ReportActionsProps {
  selectedReports: Report[];
  onReportsDeleted: () => void;
  onReportsArchived: () => void;
}

export function ReportActions({ selectedReports, onReportsDeleted, onReportsArchived }: ReportActionsProps) {
  const { toast } = useToast();
  const { deleteReports, setReportArchived } = useReports();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);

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
        onReportsDeleted();

      } catch (error) {
        // Error handled by context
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
        onReportsArchived();

      } catch (error) {
        console.error("Error archiving reports: ", error);
      } finally {
        setIsArchiving(false);
      }
    }
  };


  return (
    <div className="flex items-center gap-2">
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

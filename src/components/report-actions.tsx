
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Loader2 } from 'lucide-react';
import type { Report } from '@/lib/schema';
import { useReports } from '@/contexts/report-context';

interface ReportActionsProps {
  selectedReports: Report[];
  onReportsDeleted: () => void;
}

export function ReportActions({ selectedReports, onReportsDeleted }: ReportActionsProps) {
  const { toast } = useToast();
  const { deleteReports } = useReports();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteSelected = async () => {
    if (confirm(`Are you sure you want to delete ${selectedReports.length} selected report(s)?`)) {
      setIsDeleting(true);
      try {
        await deleteReports(selectedReports);
        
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

  return (
    <div className="flex items-center gap-2">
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

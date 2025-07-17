
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Loader2 } from 'lucide-react';
import type { Report } from '@/lib/schema';
import { db } from '@/lib/firebase';
import { writeBatch, doc } from 'firebase/firestore';

interface ReportActionsProps {
  selectedReports: Report[];
  onReportsDeleted: (deletedReportIds: string[]) => void;
}

export function ReportActions({ selectedReports, onReportsDeleted }: ReportActionsProps) {
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteSelected = async () => {
    if (confirm(`Are you sure you want to delete ${selectedReports.length} selected report(s)?`)) {
      setIsDeleting(true);
      try {
        const selectedIds = selectedReports.map(c => c.id);
        const batch = writeBatch(db);
        
        selectedIds.forEach(id => {
          const reportDocRef = doc(db, 'reports', id);
          batch.delete(reportDocRef);
        });
        
        await batch.commit();
        
        toast({
          title: 'Reports Deleted',
          description: `${selectedIds.length} report(s) have been successfully deleted.`,
        });
        onReportsDeleted(selectedIds);

      } catch (error) {
        toast({
          title: 'Error',
          description: 'An unexpected error occurred while deleting reports.',
          variant: 'destructive',
        });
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

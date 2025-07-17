
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Printer, Trash2, Loader2 } from 'lucide-react';
import type { Engineer } from '@/lib/schema';
import { PrintPreviewDialog } from './print-preview-dialog';

interface EngineerActionsProps {
  selectedEngineers: Engineer[];
  onEngineersDeleted: (deletedEngineerIds: string[]) => void;
}

export function EngineerActions({ selectedEngineers, onEngineersDeleted }: EngineerActionsProps) {
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  const handleDeleteSelected = () => {
    if (confirm(`Are you sure you want to delete ${selectedEngineers.length} selected engineer(s)?`)) {
      setIsDeleting(true);
      try {
        const selectedIds = selectedEngineers.map(c => c.id);
        // TODO: Delete from database
        console.log("Engineers to delete:", selectedIds);
        
        toast({
          title: 'Engineers Deleted',
          description: `${selectedIds.length} engineer(s) have been successfully deleted.`,
        });
        onEngineersDeleted(selectedIds);

      } catch (error) {
        toast({
          title: 'Error',
          description: 'An unexpected error occurred while deleting engineers.',
          variant: 'destructive',
        });
      } finally {
        setIsDeleting(false);
      }
    }
  };
  
  // Adapt selectedClients prop for PrintPreviewDialog
  const clientsForPreview = selectedEngineers.map(e => ({
      id: e.id,
      name: `${e.firstName} ${e.lastName || ''}`,
      code: e.code,
      email: e.email,
      phone: e.phone,
      address: e.address,
      contactPersons: e.specialization ? [{
          firstName: e.specialization,
          lastName: '',
          email: '',
          phone: '',
          address: '',
          occupation: 'Specialization'
      }] : [],
  }));

  return (
    <>
      <div className="flex items-center gap-2">
        <Button variant="outline" onClick={() => setShowPrintPreview(true)}>
          <Printer className="mr-2 h-4 w-4" />
          Print ({selectedEngineers.length})
        </Button>
        <Button variant="destructive" onClick={handleDeleteSelected} disabled={isDeleting}>
          {isDeleting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="mr-2 h-4 w-4" />
          )}
          Delete ({selectedEngineers.length})
        </Button>
      </div>

      <PrintPreviewDialog
        isOpen={showPrintPreview}
        onClose={() => setShowPrintPreview(false)}
        clients={clientsForPreview}
      />
    </>
  );
}

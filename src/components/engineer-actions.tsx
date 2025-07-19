
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Printer, Trash2, Loader2 } from 'lucide-react';
import type { Engineer } from '@/lib/schema';
import { PrintPreviewDialog } from './print-preview-dialog';
import { useEngineers } from '@/contexts/engineer-context';

interface EngineerActionsProps {
  selectedEngineers: Engineer[];
  onEngineersDeleted: () => void;
}

export function EngineerActions({ selectedEngineers, onEngineersDeleted }: EngineerActionsProps) {
  const { toast } = useToast();
  const { deleteEngineers } = useEngineers();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  const handleDeleteSelected = async () => {
    if (confirm(`Are you sure you want to delete ${selectedEngineers.length} selected engineer(s)?`)) {
      setIsDeleting(true);
      try {
        const engineerIds = selectedEngineers.map(e => e.id);
        await deleteEngineers(engineerIds);
        
        toast({
          title: 'Engineers Deleted',
          description: `${selectedEngineers.length} engineer(s) have been successfully deleted.`,
        });
        onEngineersDeleted();

      } catch (error) {
        console.error("Error deleting engineers: ", error);
      } finally {
        setIsDeleting(false);
      }
    }
  };
  
  // Adapt selectedEngineers prop for PrintPreviewDialog
  const clientsForPreview = selectedEngineers.map(e => ({
      id: e.id,
      name: `${e.firstName} ${e.lastName || ''}`,
      code: e.code,
      email: e.email,
      phone: e.phone,
      address: e.address,
      // Add company name as the main contact person name for display logic
      contactPersons: e.companyName ? [{
          firstName: e.companyName,
          lastName: '',
          email: '',
          phone: '',
          address: '',
          occupation: e.specialization // Use occupation for specialization
      }] : [],
  }));

  return (
    <>
      <div className="flex items-center gap-2">
        <Button variant="outline" onClick={() => setShowPrintPreview(true)} disabled={selectedEngineers.length === 0}>
          <Printer className="mr-2 h-4 w-4" />
          Print ({selectedEngineers.length})
        </Button>
        <Button variant="destructive" onClick={handleDeleteSelected} disabled={isDeleting || selectedEngineers.length === 0}>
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
        isEngineerPrint={true}
      />
    </>
  );
}


'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Printer, Trash2, Loader2 } from 'lucide-react';
import type { Client } from '@/lib/schema';
import { PrintPreviewDialog } from './print-preview-dialog';
import { db } from '@/lib/firebase';
import { doc, writeBatch } from 'firebase/firestore';

interface ClientActionsProps {
  selectedClients: Client[];
  onClientsDeleted: (deletedClientIds: string[]) => void;
}

export function ClientActions({ selectedClients, onClientsDeleted }: ClientActionsProps) {
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  const handleDeleteSelected = async () => {
    if (confirm(`Are you sure you want to delete ${selectedClients.length} selected client(s)?`)) {
      setIsDeleting(true);
      try {
        const selectedIds = selectedClients.map(c => c.id);
        const batch = writeBatch(db);
        
        selectedIds.forEach(id => {
          const clientDocRef = doc(db, 'clients', id);
          batch.delete(clientDocRef);
        });

        await batch.commit();
        
        toast({
          title: 'Clients Deleted',
          description: `${selectedIds.length} client(s) have been successfully deleted.`,
        });
        // The onSnapshot listener on the parent page will handle UI updates.
        // We still call this to clear the selection state in the parent.
        onClientsDeleted(selectedIds);

      } catch (error) {
        toast({
          title: 'Error',
          description: 'An unexpected error occurred while deleting clients.',
          variant: 'destructive',
        });
        console.error("Error deleting clients: ", error);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <Button variant="outline" onClick={() => setShowPrintPreview(true)} disabled={selectedClients.length === 0}>
          <Printer className="mr-2 h-4 w-4" />
          Print ({selectedClients.length})
        </Button>
        <Button variant="destructive" onClick={handleDeleteSelected} disabled={isDeleting || selectedClients.length === 0}>
          {isDeleting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="mr-2 h-4 w-4" />
          )}
          Delete ({selectedClients.length})
        </Button>
      </div>

      <PrintPreviewDialog
        isOpen={showPrintPreview}
        onClose={() => setShowPrintPreview(false)}
        clients={selectedClients}
      />
    </>
  );
}

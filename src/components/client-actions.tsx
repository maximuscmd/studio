'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { deleteClient } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Printer, Trash2, Loader2 } from 'lucide-react';
import type { Client } from '@/lib/schema';
import { PrintPreviewDialog } from './print-preview-dialog';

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
        const deletedIds: string[] = [];
        for (const client of selectedClients) {
          const success = await deleteClient(client.id);
          if (success) {
            deletedIds.push(client.id);
          } else {
            toast({
              title: 'Error',
              description: `Failed to delete ${client.name}.`,
              variant: 'destructive',
            });
          }
        }
        if (deletedIds.length > 0) {
          toast({
            title: 'Clients Deleted',
            description: `${deletedIds.length} client(s) have been successfully deleted.`,
          });
          onClientsDeleted(deletedIds);
        }
      } catch (error) {
        toast({
          title: 'Error',
          description: 'An unexpected error occurred while deleting clients.',
          variant: 'destructive',
        });
      } finally {
        setIsDeleting(false);
      }
    }
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <Button variant="outline" onClick={() => setShowPrintPreview(true)}>
          <Printer className="mr-2 h-4 w-4" />
          Print ({selectedClients.length})
        </Button>
        <Button variant="destructive" onClick={handleDeleteSelected} disabled={isDeleting}>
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

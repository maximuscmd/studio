
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Loader2 } from 'lucide-react';
import type { Device } from '@/lib/schema';
import { db } from '@/lib/firebase';
import { doc, writeBatch } from 'firebase/firestore';

interface DeviceActionsProps {
  selectedDevices: Device[];
  onDevicesDeleted: () => void;
}

export function DeviceActions({ selectedDevices, onDevicesDeleted }: DeviceActionsProps) {
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteSelected = async () => {
    if (confirm(`Are you sure you want to delete ${selectedDevices.length} selected device(s)?`)) {
      setIsDeleting(true);
      try {
        const selectedIds = selectedDevices.map(d => d.id);
        const batch = writeBatch(db);
        
        selectedIds.forEach(id => {
          const deviceDocRef = doc(db, 'devices', id);
          batch.delete(deviceDocRef);
        });

        await batch.commit();
        
        toast({
          title: 'Devices Deleted',
          description: `${selectedIds.length} device(s) have been successfully deleted.`,
        });
        onDevicesDeleted();

      } catch (error) {
        toast({
          title: 'Error',
          description: 'An unexpected error occurred while deleting devices.',
          variant: 'destructive',
        });
        console.error("Error deleting devices: ", error);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button variant="destructive" onClick={handleDeleteSelected} disabled={isDeleting || selectedDevices.length === 0}>
        {isDeleting ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="mr-2 h-4 w-4" />
        )}
        Delete ({selectedDevices.length})
      </Button>
    </div>
  );
}

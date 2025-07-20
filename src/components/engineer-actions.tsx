
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Loader2 } from 'lucide-react';
import type { Engineer } from '@/lib/schema';
import { useEngineers } from '@/contexts/engineer-context';

interface EngineerActionsProps {
  selectedEngineers: Engineer[];
  onEngineersDeleted: () => void;
}

export function EngineerActions({ selectedEngineers, onEngineersDeleted }: EngineerActionsProps) {
  const { toast } = useToast();
  const { deleteEngineers } = useEngineers();
  const [isDeleting, setIsDeleting] = useState(false);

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
  
  return (
    <div className="flex items-center gap-2">
      <Button variant="destructive" onClick={handleDeleteSelected} disabled={isDeleting || selectedEngineers.length === 0}>
        {isDeleting ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="mr-2 h-4 w-4" />
        )}
        Delete ({selectedEngineers.length})
      </Button>
    </div>
  );
}

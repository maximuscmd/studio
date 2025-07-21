
'use client';

import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useFolders } from '@/contexts/folder-context';
import { Folder, ArrowLeft, Loader2, Home } from 'lucide-react';
import { type Folder as FolderType } from '@/lib/schema';

interface MoveToFolderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onMove: (folderId: string | null) => void;
  isMoving: boolean;
}

export function MoveToFolderDialog({ isOpen, onClose, onMove, isMoving }: MoveToFolderDialogProps) {
  const { folders, loading } = useFolders();
  const [currentParentId, setCurrentParentId] = useState<string | null>(null);
  const [folderPath, setFolderPath] = useState<FolderType[]>([]);

  const currentFolder = useMemo(() => {
    return folderPath.length > 0 ? folderPath[folderPath.length - 1] : null;
  }, [folderPath]);

  const displayedFolders = useMemo(() => {
    return folders.filter(f => f.parentId === currentParentId).sort((a, b) => a.name.localeCompare(b.name));
  }, [folders, currentParentId]);

  const handleFolderClick = (folder: FolderType) => {
    setCurrentParentId(folder.id);
    setFolderPath([...folderPath, folder]);
  };

  const handleBackClick = () => {
    const newPath = [...folderPath];
    newPath.pop();
    setFolderPath(newPath);
    setCurrentParentId(newPath.length > 0 ? newPath[newPath.length - 1].id : null);
  };
  
  const handleHomeClick = () => {
    setFolderPath([]);
    setCurrentParentId(null);
  };

  const handleDialogClose = () => {
    onClose();
    // Reset state after a short delay to allow the dialog to close gracefully
    setTimeout(() => {
        handleHomeClick();
    }, 300);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleDialogClose}>
      <DialogContent className="sm:max-w-md flex flex-col h-[60vh]">
        <DialogHeader>
          <DialogTitle>Move Reports</DialogTitle>
          <DialogDescription>Select a destination folder.</DialogDescription>
        </DialogHeader>
        
        <div className="flex items-center gap-2 border-b pb-2">
            <Button variant="ghost" size="icon" onClick={handleHomeClick} disabled={currentParentId === null}>
              <Home className="h-4 w-4" />
            </Button>
            {folderPath.length > 0 && (
                <Button variant="ghost" size="icon" onClick={handleBackClick}>
                  <ArrowLeft className="h-4 w-4" />
                </Button>
            )}
            <div className="text-sm text-muted-foreground truncate">
                {currentFolder ? `${currentFolder.name}` : 'Root'}
            </div>
        </div>

        <ScrollArea className="flex-grow">
          {loading ? (
            <div className="text-center text-sm text-muted-foreground p-4">Loading folders...</div>
          ) : (
            <div className="space-y-1 pr-2">
               {displayedFolders.map(folder => (
                <div key={folder.id} onClick={() => handleFolderClick(folder)} className="flex items-center gap-2 p-2 rounded-md hover:bg-accent cursor-pointer">
                  <Folder className="h-5 w-5 text-primary" />
                  <span className="text-sm">{folder.name}</span>
                </div>
              ))}
              {displayedFolders.length === 0 && (
                <div className="text-center text-sm text-muted-foreground p-4">No subfolders here.</div>
              )}
            </div>
          )}
        </ScrollArea>
        <DialogFooter className="flex-col sm:flex-row gap-2 pt-4">
            <Button 
              onClick={() => onMove(null)} 
              variant="secondary"
              disabled={isMoving}
            >
              Move to Root (Unfiled)
            </Button>
            <Button onClick={() => onMove(currentParentId)} disabled={isMoving}>
              {isMoving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Move to "{currentFolder?.name || 'Root'}"
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


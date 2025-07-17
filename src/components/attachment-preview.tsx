
'use client';

import Image from 'next/image';
import { Button } from './ui/button';
import { Attachment } from '@/lib/schema';
import { File as FileIcon, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AttachmentPreviewProps {
  attachment: Attachment;
  onRemove: () => void;
  className?: string;
}

export function AttachmentPreview({ attachment, onRemove, className }: AttachmentPreviewProps) {
  const isImage = attachment.type.startsWith('image/');

  return (
    <div className={cn("relative group w-full aspect-square", className)}>
      <div className="absolute top-1 right-1 z-10">
         <Button 
            type="button" 
            variant="destructive" 
            size="icon" 
            className="h-6 w-6 opacity-80 group-hover:opacity-100 transition-opacity"
            onClick={onRemove}
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Remove attachment</span>
        </Button>
      </div>

      {isImage ? (
        <Image
          src={attachment.data}
          alt={attachment.name}
          fill
          className="object-cover rounded-md border"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-muted rounded-md border p-2">
          <FileIcon className="w-8 h-8 text-muted-foreground" />
          <p className="text-xs text-center text-muted-foreground mt-2 truncate">{attachment.name}</p>
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs p-1 truncate rounded-b-md opacity-0 group-hover:opacity-100 transition-opacity">
        {attachment.name}
      </div>
    </div>
  );
}

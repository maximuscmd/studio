
'use client';

import Image from 'next/image';
import { Button } from './ui/button';
import { Attachment } from '@/lib/schema';
import { File as FileIcon, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Textarea } from './ui/textarea';

interface AttachmentPreviewProps {
  attachment: Attachment;
  onRemove: () => void;
  onCommentChange: (newComment: string) => void;
  className?: string;
}

export function AttachmentPreview({ attachment, onRemove, onCommentChange, className }: AttachmentPreviewProps) {
  const isImage = attachment.type.startsWith('image/');

  return (
    <div className={cn("relative group w-full flex flex-col gap-2", className)}>
      <div className="relative w-full aspect-square">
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
            src={attachment.url}
            alt={attachment.name}
            fill
            className="object-cover rounded-md border"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-muted rounded-md border p-2">
            <FileIcon className="w-8 h-8 text-muted-foreground" />
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground truncate" title={attachment.name}>
        {attachment.name}
      </p>
      <Textarea
        value={attachment.comment || ''}
        onChange={(e) => onCommentChange(e.target.value)}
        className="text-xs h-16 resize-none"
        placeholder="Add a comment..."
      />
    </div>
  );
}

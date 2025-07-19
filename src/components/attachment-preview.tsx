
'use client';

import Image from 'next/image';
import { Button } from './ui/button';
import { Attachment } from '@/lib/schema';
import { File as FileIcon, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Textarea } from './ui/textarea';
import { FormField, FormItem, FormControl, FormMessage } from './ui/form';
import type { Control } from 'react-hook-form';

interface AttachmentPreviewProps {
  attachment: Attachment;
  onRemove: () => void;
  control: Control<any>;
  fieldName: string;
  className?: string;
}

export function AttachmentPreview({ attachment, onRemove, control, fieldName, className }: AttachmentPreviewProps) {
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
      <FormField
        control={control}
        name={fieldName}
        render={({ field }) => (
          <FormItem>
            <FormControl>
              <Textarea
                {...field}
                className="text-xs h-16 resize-none"
                placeholder="Add a comment..."
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
       />
    </div>
  );
}

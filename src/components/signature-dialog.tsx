

'use client';

import React, { useRef, useEffect, useState } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import { Button } from './ui/button';
import { Eraser, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';

interface SignatureDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (signature: string) => Promise<void>;
  value?: string;
}

export function SignatureDialog({ isOpen, onClose, onSave, value }: SignatureDialogProps) {
  const sigPadRef = useRef<SignatureCanvas>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const handleClear = () => {
    sigPadRef.current?.clear();
  };

  const handleSave = async () => {
    if (sigPadRef.current && !isSaving) {
      setIsSaving(true);
      try {
        const dataUrl = sigPadRef.current.isEmpty()
          ? ''
          : sigPadRef.current.toDataURL('image/png');
        await onSave(dataUrl);
        onClose(); // Close dialog only after successful save
      } catch (error) {
        toast({ title: "Save Failed", description: "Could not save the signature.", variant: "destructive"});
        // Don't close the dialog on error, so user can retry.
      } finally {
        setIsSaving(false);
      }
    }
  };

  useEffect(() => {
    if (isOpen && sigPadRef.current) {
      setTimeout(() => {
        if (sigPadRef.current) {
           sigPadRef.current.clear();
           if(value) {
            sigPadRef.current.fromDataURL(value);
           }
        }
      }, 100);
    }
  }, [isOpen, value]);


  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[90vw] md:max-w-[80vw] lg:max-w-[70vw] xl:max-w-[60vw] h-[80vh] flex flex-col p-2 sm:p-4">
        <DialogHeader className="p-2">
          <DialogTitle>Signature</DialogTitle>
        </DialogHeader>
        <div className="flex-grow w-full h-full p-0 m-0 rounded-md border border-input relative">
          <SignatureCanvas
            ref={sigPadRef}
            penColor="black"
            canvasProps={{ className: 'w-full h-full' }}
          />
        </div>
        <DialogFooter className="flex-col sm:flex-row sm:justify-between w-full pt-4">
           <Button
              type="button"
              variant="outline"
              onClick={handleClear}
              className="w-full sm:w-auto"
              disabled={isSaving}
            >
              <Eraser className="mr-2 h-4 w-4" />
              Clear
            </Button>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button type="button" variant="secondary" className="flex-1 sm:flex-initial" onClick={onClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button onClick={handleSave} className="flex-1 sm:flex-initial" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isSaving ? 'Saving...' : 'Save Signature'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

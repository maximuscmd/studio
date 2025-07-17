
'use client';

import { useRef, useState, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Client, ContactPerson } from '@/lib/schema';
import { Printer, Mail, Phone, Building, Share2, Loader2, Download } from 'lucide-react';
import * as htmlToImage from 'html-to-image';
import { useToast } from '@/hooks/use-toast';

interface ContactCardDialogProps {
  isOpen: boolean;
  onClose: () => void;
  client: Client | null;
  contact: ContactPerson | null;
}

export function ContactCardDialog({ isOpen, onClose, client, contact }: ContactCardDialogProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  
  const generateImage = useCallback(async () => {
    if (!cardRef.current) return null;
    setIsProcessing(true);
    try {
      // This font CSS is passed directly to the library to avoid cross-origin issues.
      const fontEmbedCss = `
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Space+Grotesk:wght@400;700&display=swap');
      `;
      const dataUrl = await htmlToImage.toPng(cardRef.current, { 
        cacheBust: true, 
        pixelRatio: 2,
        fontEmbedCSS: fontEmbedCss,
      });
      return dataUrl;
    } catch (err) {
      console.error('oops, something went wrong!', err);
      toast({
        title: 'Error Generating Image',
        description: 'Could not generate the contact card image. Please try again.',
        variant: 'destructive'
      });
      return null;
    } finally {
      setIsProcessing(false);
    }
  }, [toast]);
  
  const handleShare = async () => {
    const dataUrl = await generateImage();
    if (!dataUrl) return;

    try {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], 'contact-card.png', { type: blob.type });

        if (navigator.share && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Contact Card',
            text: `Here is the contact card for ${contact?.firstName}`,
            files: [file],
          });
        } else {
          // Fallback for browsers that don't support Web Share API or file sharing
          toast({
              title: "Sharing Not Supported",
              description: "Your browser doesn't support sharing files directly. The image will be downloaded instead.",
          })
          handleDownload(dataUrl);
        }
    } catch (error: any) {
        if (error.name !== 'AbortError') {
            console.error('Share failed:', error);
            toast({
                title: 'Share Failed',
                description: 'Could not share the contact card. Please try downloading it.',
                variant: 'destructive'
            });
        }
    }
  };

  const handleDownload = async (dataUrl?: string) => {
    const url = dataUrl || await generateImage();
    if (!url) return;
    
    const link = document.createElement('a');
    link.download = `contact-card-${contact?.firstName?.toLowerCase() || 'contact'}.png`;
    link.href = url;
    link.click();
  };

  const handlePrint = () => {
    const printContents = document.getElementById('print-card-content')?.innerHTML;
    const printWindow = window.open('', '_blank');
    
    if (printWindow && printContents) {
      printWindow.document.write(`
        <html><head><title>Print Contact Card</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Space+Grotesk:wght@400;700&display=swap');
          @page { size: 85.6mm 53.98mm; margin: 0; }
          body { font-family: 'Inter', sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .card-print-wrapper { width: 85.6mm; height: 53.98mm; padding: 5mm; box-sizing: border-box; display: flex; align-items: center; justify-content: center;}
        </style>
        </head><body><div class="card-print-wrapper">${printContents}</div></body></html>`);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };

  const contactName = [contact?.firstName, contact?.lastName].filter(Boolean).join(' ');

  const renderCardContent = () => (
    <div className="w-[337px] h-[212px] bg-white dark:bg-card shadow-lg rounded-lg p-4 flex flex-col justify-between text-card-foreground transform scale-90">
      <div className="text-right">
        <h3 className="text-lg font-bold font-headline flex items-center justify-end gap-2"><Building className="w-4 h-4" />{client?.name}</h3>
        <p className="text-xs text-muted-foreground">{client?.address}</p>
      </div>
      <div>
        <h4 className="text-xl font-bold font-headline">{contactName}</h4>
        {contact?.occupation && <p className="text-sm text-primary">{contact.occupation}</p>}
        <div className="mt-2 text-xs space-y-1 text-muted-foreground">
          {contact?.phone && <p className="flex items-center gap-2"><Phone className="w-3 h-3"/>{contact.phone}</p>}
          {contact?.email && <p className="flex items-center gap-2"><Mail className="w-3 h-3"/>{contact.email}</p>}
        </div>
      </div>
    </div>
  );

  if (!client || !contact) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Contact Card: {contactName}</DialogTitle>
          <DialogDescription>Share, print, or download this contact card.</DialogDescription>
        </DialogHeader>
        <div className="py-4 flex items-center justify-center" id="card-preview-area">
            {/* This is the element that will be converted to an image */}
            <div ref={cardRef}>{renderCardContent()}</div>
            {/* This is a hidden version for printing with specific dimensions */}
            <div id="print-card-content" className="hidden">{renderCardContent()}</div>
        </div>
        <DialogFooter className="flex-col-reverse sm:flex-row gap-2 sm:gap-0">
          <DialogClose asChild>
            <Button type="button" variant="secondary" className="w-full sm:w-auto">
              Close
            </Button>
          </DialogClose>
          <div className="flex w-full sm:w-auto gap-2">
            <Button onClick={handlePrint} className="flex-1 sm:flex-initial" disabled={isProcessing}>
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
            <Button onClick={handleShare} className="flex-1 sm:flex-initial" disabled={isProcessing}>
                {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Share2 className="mr-2 h-4 w-4" />}
                Share
            </Button>
            <Button onClick={() => handleDownload()} variant="outline" className="flex-1 sm:flex-initial" disabled={isProcessing}>
                <Download className="mr-2 h-4 w-4" />
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

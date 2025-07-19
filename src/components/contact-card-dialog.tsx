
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
import { Mail, Phone, Building, Share2, Loader2, Download, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import VCard from 'vcf';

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
  
  const generateVcf = useCallback(() => {
    if (!contact) return null;

    const vCard = new VCard();
    const fullName = [contact.firstName, contact.lastName].filter(Boolean).join(' ');
    
    vCard.set('fn', fullName);
    vCard.set('n', [contact.lastName || '', contact.firstName || ''].filter(Boolean).join(';'));
    if (contact.phone) vCard.set('tel', contact.phone, {type: 'work'});
    if (contact.email) vCard.set('email', contact.email, {type: 'work'});
    if (client?.name) vCard.set('org', client.name);
    if (contact.occupation) vCard.set('title', contact.occupation);
    if (contact.address) vCard.set('adr', contact.address, {type: 'work'});

    const vcfString = vCard.toString();
    const blob = new Blob([vcfString], { type: "text/vcard;charset=utf-8" });
    const fileName = `contact-${fullName.replace(/\s/g, '-')}.vcf`;
    
    return { blob, fileName };

  }, [client, contact]);

  const handleShare = async () => {
    if (!contact) return;
    setIsProcessing(true);
    const contactName = [contact.firstName, contact.lastName].filter(Boolean).join(' ');
    
    let shareText = `${contactName}`;
    if (client?.name) shareText += `\n${client.name}`;
    if (contact.phone) shareText += `\nPhone: ${contact.phone}`;
    if (contact.email) shareText += `\nEmail: ${contact.email}`;

    try {
        if (navigator.share) {
            await navigator.share({
                title: `Contact: ${contactName}`,
                text: shareText,
            });
        } else {
             toast({
                title: "Sharing Not Supported",
                description: "Your browser doesn't support the Web Share API. Please use the download button instead.",
                variant: 'destructive',
            });
        }
    } catch (error: any) {
        if (error.name !== 'AbortError') {
            console.error('Share failed:', error);
            toast({
                title: 'Share Failed',
                description: 'The share action was cancelled or failed.',
                variant: 'destructive'
            });
        }
    } finally {
        setIsProcessing(false);
    }
  };

  const handleDownloadVcf = () => {
    const vcfData = generateVcf();
    if (vcfData) {
        const { blob, fileName } = vcfData;
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
    } else {
        toast({ title: 'Error', description: 'Could not generate VCF file.', variant: 'destructive' });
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
        <h4 className="text-xl font-bold font-headline flex items-center gap-2"><User className="w-5 h-5" />{contactName}</h4>
        {contact?.occupation && <p className="text-sm text-primary ml-7">{contact.occupation}</p>}
        <div className="mt-2 text-xs space-y-1 text-muted-foreground ml-7">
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
          <DialogDescription>Share or download this contact information.</DialogDescription>
        </DialogHeader>
        <div className="py-4 flex items-center justify-center" id="card-preview-area">
            <div ref={cardRef}>{renderCardContent()}</div>
        </div>
        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
            <div className='flex gap-2 w-full sm:w-auto'>
                 <Button onClick={handleShare} className="flex-1" disabled={isProcessing}>
                    {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Share2 className="mr-2 h-4 w-4" />}
                    Share
                </Button>
                <Button onClick={handleDownloadVcf} variant="outline" className="flex-1" disabled={isProcessing}>
                    <Download className="mr-2 h-4 w-4" />
                    Save as Contact
                </Button>
            </div>
            <div className='flex w-full sm:w-auto'>
                <DialogClose asChild>
                    <Button type="button" variant="secondary" className="w-full">
                    Close
                    </Button>
                </DialogClose>
            </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

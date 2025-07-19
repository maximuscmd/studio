
'use client';

import { useRef, useCallback } from 'react';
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
import { Mail, Phone, Building, Download, User, Printer } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import VCard from 'vcf';
import { formatWhatsAppLink } from '@/lib/utils';

interface ContactCardDialogProps {
  isOpen: boolean;
  onClose: () => void;
  client: Client | null;
  contact: ContactPerson | null;
}

export function ContactCardDialog({ isOpen, onClose, client, contact }: ContactCardDialogProps) {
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

  const handleShareToWhatsApp = () => {
    if (!contact) return;
    const contactName = [contact.firstName, contact.lastName].filter(Boolean).join(' ');
    
    let shareText = `*Info Kontak:*\n- Nama: ${contactName}`;
    if (client?.name) shareText += `\n- Perusahaan: ${client.name}`;
    if (contact.occupation) shareText += `\n- Posisi: ${contact.occupation}`;
    if (contact.phone) shareText += `\n- Telepon: ${contact.phone}`;
    if (contact.email) shareText += `\n- Email: ${contact.email}`;

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(whatsappUrl, '_blank');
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

  const handlePrint = () => {
    const cardElement = document.getElementById('card-preview-area-printable');
    if (cardElement) {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write('<html><head><title>Print Contact Card</title>');
            printWindow.document.write('<style>body { font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; } .card-container { transform: scale(2); transform-origin: top left; } </style>');
            printWindow.document.write('</head><body>');
            printWindow.document.write('<div class="card-container">');
            printWindow.document.write(cardElement.innerHTML);
            printWindow.document.write('</div>');
            printWindow.document.write('</body></html>');
            printWindow.document.close();
            printWindow.focus();
            setTimeout(() => {
                printWindow.print();
                printWindow.close();
            }, 250);
        }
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
          <DialogDescription>Share, save, or print this contact information.</DialogDescription>
        </DialogHeader>
        <div className="py-4 flex items-center justify-center" id="card-preview-area-printable">
            <div>{renderCardContent()}</div>
        </div>
        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
            <div className='flex gap-2 w-full sm:w-auto'>
                <Button onClick={handleShareToWhatsApp} className="flex-1">
                    <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.894 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.888-.001 2.225.651 4.315 1.731 6.26l.16.288-1.035 3.823 3.825-1.045.289.171z"/></svg>
                    Share
                </Button>
                <Button onClick={handleDownloadVcf} variant="outline" className="flex-1">
                    <Download className="mr-2 h-4 w-4" />
                    Save Contact
                </Button>
                 <Button onClick={handlePrint} variant="outline" className="flex-1">
                    <Printer className="mr-2 h-4 w-4" />
                    Print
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

    

'use client';

import { useRef, useCallback } from 'react';
import jsPDF from 'jspdf';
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
import { formatWhatsAppLink } from '@/lib/utils';

interface ContactCardDialogProps {
  isOpen: boolean;
  onClose: () => void;
  client: Client | null;
  contact: ContactPerson | null;
}

export function ContactCardDialog({ isOpen, onClose, client, contact }: ContactCardDialogProps) {
  const { toast } = useToast();
  const cardPreviewRef = useRef<HTMLDivElement>(null);
  
  const handleShareToWhatsApp = () => {
    if (!contact || !client) return;
    const contactName = [contact.firstName, contact.lastName].filter(Boolean).join(' ');
    
    let shareText = `*Info Kontak:*\n- Nama: ${contactName}`;
    if (client.name) shareText += `\n- Perusahaan: ${client.name}`;
    if (contact.occupation) shareText += `\n- Posisi: ${contact.occupation}`;
    if (contact.phone) shareText += `\n- Telepon: ${contact.phone}`;
    if (contact.email) shareText += `\n- Email: ${contact.email}`;

    const whatsappUrl = formatWhatsAppLink('', shareText);
    window.open(whatsappUrl, '_blank');
  };

  const handleDownloadPdf = useCallback(async () => {
    if (!client || !contact) {
      toast({ title: 'Error', description: 'Could not generate PDF. Missing data.', variant: 'destructive' });
      return;
    }

    try {
        const doc = new jsPDF({
            orientation: 'landscape',
            unit: 'mm',
            format: [85, 55] // Standard business card size
        });

        // Set fonts (jsPDF has built-in fonts)
        const headlineFont = 'Helvetica';
        const bodyFont = 'Helvetica';

        // Background
        doc.setFillColor(255, 255, 255); // White background from --card
        doc.rect(0, 0, 85, 55, 'F');
        
        // --- Header Section ---
        // "Logo" - Simplified for SOLNA
        doc.setFillColor(36, 42, 84); // Navy blue from --primary HSL(240, 38%, 30%)
        doc.rect(5, 5, 20, 10, 'F');
        doc.setFont(headlineFont, 'bold');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(8);
        doc.text('SOLNA', 15, 10.5, { align: 'center' });
        
        // Company Name
        doc.setFont(headlineFont, 'bold');
        doc.setTextColor(0, 0, 0); // --card-foreground
        doc.setFontSize(8);
        doc.text(client.name, 80, 9, { align: 'right' });
        
        // Company Address
        if(client.address) {
          doc.setFont(bodyFont, 'normal');
          doc.setFontSize(5);
          doc.setTextColor(100, 116, 139); // --muted-foreground
          doc.text(client.address, 80, 12, { align: 'right', maxWidth: 30 });
        }


        // --- Footer Section ---
        const contactName = [contact.firstName, contact.lastName].filter(Boolean).join(' ');
        
        // Contact Name
        doc.setFont(headlineFont, 'bold');
        doc.setTextColor(0, 0, 0); // --card-foreground
        doc.setFontSize(11);
        doc.text(contactName, 5, 35);
        
        // Occupation
        if(contact.occupation){
            doc.setFont(bodyFont, 'normal');
            doc.setTextColor(36, 42, 84); // --primary
            doc.setFontSize(7);
            doc.text(contact.occupation, 5, 39);
        }
        
        // Contact Details
        const detailsStartY = 45;
        const detailsSpacing = 3.5;
        let currentY = detailsStartY;
        doc.setFont(bodyFont, 'normal');
        doc.setFontSize(6);
        doc.setTextColor(100, 116, 139); // --muted-foreground

        if(contact.phone) {
            doc.text(`Tel: ${contact.phone}`, 5, currentY);
            currentY += detailsSpacing;
        }
        if(contact.email) {
            doc.text(`Email: ${contact.email}`, 5, currentY);
        }

        const fileName = `kartu-nama-${contactName.replace(/\s/g, '-')}.pdf`;
        doc.save(fileName);

        toast({ title: 'Success', description: 'Business card PDF has been downloaded.' });
      } catch (err) {
        console.error(err);
        toast({ title: 'Error', description: 'Failed to generate PDF.', variant: 'destructive' });
      }
  }, [client, contact, toast]);


  const handlePrint = () => {
    if (!cardPreviewRef.current) return;
    const printWindow = window.open('', '_blank');
    if (printWindow) {
        printWindow.document.write('<html><head><title>Print Contact Card</title>');
        printWindow.document.write('<style>@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Space+Grotesk:wght@400;700&display=swap"); body { margin: 0; } .card-container { display: inline-block; transform: scale(2.5); transform-origin: top left; } img { max-width: 100%; height: auto; display: block; border: 1px solid #ccc; } @media print { .card-container { transform: scale(1); border: none; } }</style>');
        printWindow.document.write('</head><body><div class="card-container">');
        
        const cardHtml = cardPreviewRef.current.outerHTML;
        printWindow.document.write(cardHtml);
        printWindow.document.write('</div></body></html>');
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 500);
    }
  };
  
  const contactName = [contact?.firstName, contact?.lastName].filter(Boolean).join(' ');

  const renderCardContent = () => (
    <div ref={cardPreviewRef} className="w-[336px] h-[204px] bg-card text-card-foreground p-5 flex flex-col justify-between font-body" style={{ fontFamily: 'Inter, sans-serif' }}>
        {/* Header */}
        <div className="flex justify-between items-start">
             <div className="border border-primary text-primary p-2 rounded-lg flex items-center justify-center w-auto h-12 px-4">
               <span className="font-bold text-xl font-headline leading-tight">SOLNA</span>
             </div>
            <div className="text-right">
                <h3 className="text-lg font-bold font-headline" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{client?.name}</h3>
                <p className="text-xs text-muted-foreground max-w-40 truncate">{client?.address}</p>
            </div>
        </div>

        {/* Footer */}
        <div>
            <h4 className="text-2xl font-bold font-headline" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{contactName}</h4>
            {contact?.occupation && <p className="text-sm text-primary -mt-1">{contact.occupation}</p>}
            <div className="mt-3 text-xs space-y-1 text-muted-foreground">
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
        <div className="py-4 flex items-center justify-center bg-muted/50 rounded-md">
            {renderCardContent()}
        </div>
        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
            <div className='flex gap-2 w-full sm:w-auto'>
                <Button onClick={handleShareToWhatsApp} className="flex-1">
                    <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.894 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.888-.001 2.225.651 4.315 1.731 6.26l.16.288-1.035 3.823 3.825-1.045.289.171z"/></svg>
                    WhatsApp
                </Button>
                <Button onClick={handleDownloadPdf} variant="outline" className="flex-1">
                    <Download className="mr-2 h-4 w-4" />
                    Unduh PDF
                </Button>
                 <Button onClick={handlePrint} variant="outline" className="flex-1">
                    <Printer className="mr-2 h-4 w-4" />
                    Cetak
                </Button>
            </div>
            <div className='flex w-full sm:w-auto'>
                <DialogClose asChild>
                    <Button type="button" variant="secondary" className="w-full">
                    Tutup
                    </Button>
                </DialogClose>
            </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

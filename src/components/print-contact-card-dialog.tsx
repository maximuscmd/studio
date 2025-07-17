
'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Client, ContactPerson } from '@/lib/schema';
import { Printer, Mail, Phone, MapPin, Briefcase, Building } from 'lucide-react';

interface PrintContactCardDialogProps {
  isOpen: boolean;
  onClose: () => void;
  client: Client | null;
  contact: ContactPerson | null;
}

export function PrintContactCardDialog({ isOpen, onClose, client, contact }: PrintContactCardDialogProps) {
  
  const handlePrint = () => {
    const printContents = document.getElementById('print-card-content')?.innerHTML;
    const printWindow = window.open('', '_blank');
    
    if (printWindow && printContents) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Print Contact Card</title>
            <style>
              @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Space+Grotesk:wght@400;700&display=swap');
              @page {
                size: 85.6mm 53.98mm; /* Business card size */
                margin: 0;
              }
              body { 
                font-family: 'Inter', sans-serif; 
                color: #333; 
                margin: 0;
                padding: 0;
                -webkit-print-color-adjust: exact; 
                print-color-adjust: exact;
              }
              .card {
                width: 85.6mm;
                height: 53.98mm;
                padding: 5mm;
                box-sizing: border-box;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                border: 1px solid #eee;
              }
              .header {
                text-align: right;
              }
              .company-name {
                font-family: 'Space Grotesk', sans-serif; 
                font-weight: 700;
                font-size: 10pt;
                margin: 0;
              }
              .company-address {
                font-size: 6pt;
                color: #666;
                margin: 0;
              }
              .contact-info {
                text-align: left;
              }
              .contact-name {
                font-family: 'Space Grotesk', sans-serif; 
                font-weight: 700;
                font-size: 12pt;
                margin: 0;
              }
              .contact-occupation {
                font-size: 8pt;
                color: #555;
                margin: 0 0 5px 0;
              }
              .contact-details p {
                font-size: 7pt;
                margin: 2px 0;
                display: flex;
                align-items: center;
                gap: 5px;
              }
              .icon {
                width: 10px;
                height: 10px;
              }
            </style>
          </head>
          <body>
            ${printContents}
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };

  const contactName = [contact?.firstName, contact?.lastName].filter(Boolean).join(' ');

  const renderPreviewContent = () => {
    if (!client || !contact) return '';
    return `
      <div class="card">
        <div class="header">
          <h1 class="company-name">${client.name}</h1>
          ${client.address ? `<p class="company-address">${client.address}</p>` : ''}
        </div>
        <div class="contact-info">
          <h2 class="contact-name">${contactName}</h2>
          ${contact.occupation ? `<p class="contact-occupation">${contact.occupation}</p>` : ''}
          <div class="contact-details">
            ${contact.phone ? `<p><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>${contact.phone}</p>` : ''}
            ${contact.email ? `<p><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>${contact.email}</p>` : ''}
          </div>
        </div>
      </div>
    `;
  };

  if (!client || !contact) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Print Preview: {contactName}</DialogTitle>
        </DialogHeader>
        <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-md flex items-center justify-center">
            {/* Live Preview */}
            <div className="w-[337px] h-[212px] bg-white dark:bg-card shadow-lg rounded-lg p-4 flex flex-col justify-between text-card-foreground transform scale-90">
                <div className="text-right">
                    <h3 className="text-lg font-bold font-headline flex items-center justify-end gap-2"><Building className="w-4 h-4" />{client.name}</h3>
                    <p className="text-xs text-muted-foreground">{client.address}</p>
                </div>
                <div>
                    <h4 className="text-xl font-bold font-headline">{contactName}</h4>
                    {contact.occupation && <p className="text-sm text-primary">{contact.occupation}</p>}
                    <div className="mt-2 text-xs space-y-1 text-muted-foreground">
                        {contact.phone && <p className="flex items-center gap-2"><Phone className="w-3 h-3"/>{contact.phone}</p>}
                        {contact.email && <p className="flex items-center gap-2"><Mail className="w-3 h-3"/>{contact.email}</p>}
                    </div>
                </div>
            </div>
        </div>
         <div id="print-card-content" className="hidden" dangerouslySetInnerHTML={{ __html: renderPreviewContent() }} />
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              Close
            </Button>
          </DialogClose>
          <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print Card
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

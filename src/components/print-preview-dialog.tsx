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
import { Client } from '@/lib/schema';
import { Printer } from 'lucide-react';
import { formatWhatsAppLink } from '@/lib/utils';

interface PrintPreviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  clients: Client[];
}

export function PrintPreviewDialog({ isOpen, onClose, clients }: PrintPreviewDialogProps) {
  
  const handlePrint = () => {
    const printContents = document.getElementById('print-preview-content')?.innerHTML;
    const printWindow = window.open('', '_blank');
    
    if (printWindow && printContents) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Print Preview</title>
            <style>
              @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Space+Grotesk:wght@400;700&display=swap');
              body { 
                font-family: 'Inter', sans-serif; 
                color: #333; 
                margin: 0;
                padding: 0;
              }
              a {
                color: inherit;
                text-decoration: none;
              }
              .page-break { 
                page-break-after: always; 
                clear: both;
              }
              .card-grid { 
                display: grid; 
                grid-template-columns: 1fr 1fr; 
                gap: 20px; 
                padding: 20px;
              }
              .card { 
                border: 1px solid #e0e0e0; 
                border-radius: 12px; 
                padding: 20px; 
                box-sizing: border-box; 
                display: flex; 
                flex-direction: column; 
                overflow: hidden; /* Crop content */
                break-inside: avoid; /* Avoid breaking card across pages */
              }
              h2 { 
                font-family: 'Space Grotesk', sans-serif; 
                font-size: 1.25rem; 
                margin: 0 0 5px; 
                display: flex; 
                align-items: flex-start; 
                gap: 8px; 
              }
              p { 
                margin: 4px 0; 
                font-size: 0.9rem; 
                display: flex; 
                align-items: flex-start; 
                gap: 8px; 
                color: #555; 
              }
              hr { 
                border: 0; 
                border-top: 1px solid #eee; 
                margin: 15px 0; 
              }
              .icon { 
                width: 16px; 
                height: 16px; 
                flex-shrink: 0;
                margin-top: 2px;
              }
              .contact-person { 
                font-weight: 500; 
                color: #333; 
              }
              .occupation { 
                font-size: 0.8rem; 
                color: #777; 
              }
              @media print {
                @page {
                  size: A4;
                  margin: 1cm;
                }
                body { 
                  -webkit-print-color-adjust: exact; 
                  print-color-adjust: exact;
                }
                .card-grid {
                  padding: 0;
                }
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
      // Give the browser a moment to render content before printing
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };

  const generatePrintContent = (client: Client) => {
    let content = `<div class="card">`;
    content += `<h2><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon" style="margin-top: 4px;"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2Z"/><path d="M6 18h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 6h4"/><path d="M6 10h.01"/><path d="M6 14h.01"/><path d="M6 6h.01"/></svg>${client.name}</h2>`;
    if (client.code) content += `<p style="margin-left: 32px; margin-top: -5px; font-size: 0.8rem;">${client.code}</p>`;
    if (client.email) content += `<p><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>${client.email}</p>`;
    if (client.phone) content += `<p><a href="${formatWhatsAppLink(client.phone)}" target="_blank"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>${client.phone}</a></p>`;
    if (client.address) content += `<p><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>${client.address}</p>`;

    const firstContact = client.contactPersons && client.contactPersons.length > 0 ? client.contactPersons[0] : null;

    if (firstContact) {
      const hasContactDetails = [firstContact.firstName, firstContact.lastName, firstContact.occupation, firstContact.email, firstContact.phone, firstContact.address].some(Boolean);
      if (hasContactDetails) {
        content += '<hr />';
        const contactName = [firstContact.firstName, firstContact.lastName].filter(Boolean).join(' ');
        if (contactName) {
          content += `<p class="contact-person"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>${contactName}</p>`;
        }
        if (firstContact.occupation) {
          content += `<p class="occupation" style="margin-left: 32px; margin-top: -2px;"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/></svg>${firstContact.occupation}</p>`;
        }
         if (firstContact.email) content += `<p style="margin-left: 32px;"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>${firstContact.email}</p>`;
         if (firstContact.phone) content += `<p style="margin-left: 32px;"><a href="${formatWhatsAppLink(firstContact.phone)}" target="_blank"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>${firstContact.phone}</a></p>`;
         if (firstContact.address) content += `<p style="margin-left: 32px;"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>${firstContact.address}</p>`;
      }
    }
    content += `</div>`;
    return content;
  };
  
  const renderPreviewContent = () => {
    let contentHtml = '<div class="card-grid">';
    clients.forEach((client, index) => {
      contentHtml += generatePrintContent(client);
      // Assuming 4 cards per A4 page in a 2x2 layout is a good fit.
      // This adds a page break after the 4th, 8th, 12th card, etc.
      if ((index + 1) % 4 === 0 && index < clients.length - 1) {
        contentHtml += `</div><div class="page-break"></div><div class="card-grid">`;
      }
    });
    contentHtml += '</div>';
    return contentHtml;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Print Preview</DialogTitle>
        </DialogHeader>
        <div className="flex-grow overflow-auto bg-gray-100 dark:bg-gray-800 p-4 rounded-md">
           <div id="print-preview-content" dangerouslySetInnerHTML={{ __html: renderPreviewContent() }}/>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              Close
            </Button>
          </DialogClose>
          <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print Now
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

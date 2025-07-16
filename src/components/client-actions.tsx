'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { deleteClient } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Printer, Trash2, Loader2 } from 'lucide-react';
import type { Client } from '@/lib/schema';

interface ClientActionsProps {
  selectedClients: Client[];
  onClientsDeleted: (deletedClientIds: string[]) => void;
}

export function ClientActions({ selectedClients, onClientsDeleted }: ClientActionsProps) {
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteSelected = async () => {
    if (confirm(`Are you sure you want to delete ${selectedClients.length} selected client(s)?`)) {
      setIsDeleting(true);
      try {
        const deletedIds: string[] = [];
        for (const client of selectedClients) {
          const success = await deleteClient(client.id);
          if (success) {
            deletedIds.push(client.id);
          } else {
            toast({
              title: 'Error',
              description: `Failed to delete ${client.name}.`,
              variant: 'destructive',
            });
          }
        }
        if (deletedIds.length > 0) {
          toast({
            title: 'Clients Deleted',
            description: `${deletedIds.length} client(s) have been successfully deleted.`,
          });
          onClientsDeleted(deletedIds);
        }
      } catch (error) {
        toast({
          title: 'Error',
          description: 'An unexpected error occurred while deleting clients.',
          variant: 'destructive',
        });
      } finally {
        setIsDeleting(false);
      }
    }
  };
  
  const handlePrintSelected = () => {
    const printArea = document.getElementById('print-area');
    if (printArea && selectedClients.length > 0) {
      let content = '<html><head><title>Print Selected Clients</title>';
      content += `
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Space+Grotesk:wght@400;700&display=swap');
          body { font-family: 'Inter', sans-serif; color: #333; }
          .page-break { page-break-after: always; }
          .card-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
          .card { 
            border: 1px solid #e0e0e0; 
            border-radius: 12px; 
            padding: 20px; 
            box-sizing: border-box; 
            display: flex; 
            flex-direction: column; 
          }
          h2 { font-family: 'Space Grotesk', sans-serif; font-size: 1.25rem; margin: 0 0 5px; display: flex; align-items: center; gap: 8px; }
          p { margin: 4px 0; font-size: 0.9rem; display: flex; align-items: center; gap: 8px; color: #555; }
          hr { border: 0; border-top: 1px solid #eee; margin: 15px 0; }
          .icon { width: 16px; height: 16px; }
          .contact-person { font-weight: 500; color: #333; }
          .occupation { font-size: 0.8rem; color: #777; }
          @media print {
            body { -webkit-print-color-adjust: exact; }
          }
        </style>
      `;
      content += '</head><body><div class="card-grid">';

      selectedClients.forEach((client, index) => {
        content += `<div class="card">`;
        content += `<h2><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2Z"/><path d="M6 18h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 6h4"/><path d="M6 10h.01"/><path d="M6 14h.01"/><path d="M6 6h.01"/></svg>${client.name}</h2>`;
        if (client.code) content += `<p style="margin-left: 32px; margin-top: -5px; font-size: 0.8rem;">${client.code}</p>`;
        if (client.email) content += `<p><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>${client.email}</p>`;
        if (client.phone) content += `<p><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>${client.phone}</p>`;
        
        const firstContact = client.contactPersons && client.contactPersons.length > 0 ? client.contactPersons[0] : null;

        if(firstContact && (firstContact.firstName || firstContact.lastName || firstContact.occupation)) {
            content += '<hr />';
            const contactName = [firstContact.firstName, firstContact.lastName].filter(Boolean).join(' ');
            if (contactName) {
                content += `<p class="contact-person"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>${contactName}</p>`;
            }
            if(firstContact.occupation) {
                content += `<p class="occupation" style="margin-left: 32px; margin-top: -2px;"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/></svg>${firstContact.occupation}</p>`;
            }
        }
        
        content += `</div>`;

        if ((index + 1) % 4 === 0 && index < selectedClients.length - 1) {
          content += `</div><div class="page-break"></div><div class="card-grid">`;
        }
      });
      content += '</div></body></html>';

      printArea.innerHTML = content;
      window.print();
      printArea.innerHTML = '';
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" onClick={handlePrintSelected}>
        <Printer className="mr-2 h-4 w-4" />
        Print ({selectedClients.length})
      </Button>
      <Button variant="destructive" onClick={handleDeleteSelected} disabled={isDeleting}>
        {isDeleting ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="mr-2 h-4 w-4" />
        )}
        Delete ({selectedClients.length})
      </Button>
    </div>
  );
}

'use client';

import type { Client } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreVertical, Pencil, Trash2, Printer, Building, Mail, Phone, User, Briefcase, MapPin } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { deleteClient } from '@/lib/actions';
import { Separator } from './ui/separator';
import { formatWhatsAppLink } from '@/lib/utils';

interface ClientCardProps {
  client: Client;
  isSelected: boolean;
  onSelectChange: (clientId: string, isSelected: boolean) => void;
  onClientDeleted: (deletedClientIds: string[]) => void;
}

export function ClientCard({ client, isSelected, onSelectChange, onClientDeleted }: ClientCardProps) {
  const { toast } = useToast();

  const handlePrint = () => {
    const printWindow = window.open('', '', 'height=800,width=800');
    if (printWindow) {
      printWindow.document.write('<html><head><title>Print Client</title>');
      // Simple inline styles for printing
      printWindow.document.write(`
        <style>
          body { font-family: sans-serif; padding: 20px; }
          .card { border: 1px solid #ccc; border-radius: 8px; padding: 15px; margin-bottom: 20px; }
          h2 { margin-top: 0; }
          p { margin: 5px 0; }
          hr { border: 0; border-top: 1px solid #eee; margin: 15px 0; }
        </style>
      `);
      printWindow.document.write('</head><body>');
      printWindow.document.write(document.getElementById(`client-card-${client.id}`)?.innerHTML || '');
      printWindow.document.write('</body></html>');
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
    }
  };

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to delete ${client.name}?`)) {
      const success = await deleteClient(client.id);
      if (success) {
        toast({ title: "Client Deleted", description: `${client.name} has been successfully deleted.` });
        onClientDeleted([client.id]);
      } else {
        toast({ title: "Error", description: `Could not delete ${client.name}.`, variant: "destructive" });
      }
    }
  };

  const contact = client.contactPersons && client.contactPersons.length > 0 ? client.contactPersons[0] : null;

  return (
    <Card className="flex flex-col justify-between hover:shadow-lg transition-shadow duration-300 relative">
       <div className="absolute top-4 right-4 z-10">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={handlePrint}>
              <Printer className="mr-2 h-4 w-4" />
              <span>Print</span>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
               <Link href={`/client-data/${client.id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" />
                <span>Edit</span>
               </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={handleDelete} className="text-destructive">
              <Trash2 className="mr-2 h-4 w-4" />
              <span>Delete</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
       <div className="absolute top-4 left-4 z-10">
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelectChange(client.id, !!checked)}
          aria-label={`Select ${client.name}`}
        />
      </div>
      <div id={`client-card-${client.id}`}>
        <CardHeader className="pt-12">
          <CardTitle className="flex items-start gap-2">
            <Building className="h-6 w-6 text-muted-foreground mt-1" />
            <span className="flex-1">{client.name}</span>
          </CardTitle>
           {client.code && <p className="text-sm text-muted-foreground ml-8 -mt-1">{client.code}</p>}
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-4">
           <div>
            {client.email && (
              <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> {client.email}</p>
            )}
            {client.phone && (
              <a href={formatWhatsAppLink(client.phone)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline">
                <Phone className="h-4 w-4" /> {client.phone}
              </a>
            )}
             {client.address && (
              <p className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-1" /> {client.address}</p>
            )}
           </div>

          {contact && (
             <>
                <Separator />
                <div>
                    <p className="flex items-center gap-2 font-semibold text-foreground">
                        <User className="h-4 w-4 text-muted-foreground" />
                        {contact.firstName || ''} {contact.lastName || ''}
                    </p>
                    {contact.occupation && (
                        <p className="flex items-center gap-2 pl-[24px] text-xs">
                             <Briefcase className="h-3 w-3" />
                            {contact.occupation}
                        </p>
                    )}
                     {contact.email && (
                        <p className="flex items-center gap-2 pl-[24px]">
                            <Mail className="h-4 w-4" />
                           {contact.email}
                        </p>
                    )}
                    {contact.phone && (
                        <a href={formatWhatsAppLink(contact.phone)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 pl-[24px] hover:underline">
                            <Phone className="h-4 w-4" />
                           {contact.phone}
                        </a>
                    )}
                    {contact.address && (
                       <p className="flex items-start gap-2 pl-[24px]"><MapPin className="h-4 w-4 mt-1" /> {contact.address}</p>
                    )}
                </div>
            </>
          )}

        </CardContent>
      </div>
    </Card>
  );
}

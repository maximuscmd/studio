
'use client';

import type { Client } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2, Building, Mail, Phone, User, Briefcase, MapPin, Eye, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { Separator } from './ui/separator';
import { formatWhatsAppLink } from '@/lib/utils';
import { db } from '@/lib/firebase';
import { doc, deleteDoc } from 'firebase/firestore';
import { useState } from 'react';

interface ClientCardProps {
  client: Client;
  isSelected: boolean;
  onSelectChange: (clientId: string, isSelected: boolean) => void;
  onClientDeleted: (deletedClientIds: string[]) => void;
}

export function ClientCard({ client, isSelected, onSelectChange, onClientDeleted }: ClientCardProps) {
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to delete ${client.name}?`)) {
      setIsDeleting(true);
      try {
        const clientDocRef = doc(db, 'clients', client.id);
        await deleteDoc(clientDocRef);
        toast({ title: "Client Deleted", description: `${client.name} has been successfully deleted.` });
        // The onSnapshot listener on the parent page will handle the UI update.
        // No need to call onClientDeleted here.
      } catch (error) {
        toast({ title: "Error", description: `Failed to delete ${client.name}.`, variant: "destructive" });
        console.error("Error deleting client: ", error);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const contact = client.contactPersons && client.contactPersons.length > 0 ? client.contactPersons[0] : null;

  return (
    <Card className="flex flex-col justify-between hover:shadow-lg transition-shadow duration-300 relative">
       <div className="absolute top-4 left-4 z-10">
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelectChange(client.id, !!checked)}
          aria-label={`Select ${client.name}`}
        />
      </div>
      <div id={`client-card-${client.id}`} className="flex flex-col flex-grow">
        <CardHeader className="pt-12">
          <CardTitle className="flex items-start gap-2 hover:underline">
             <Link href={`/client-data/${client.id}`} className="flex items-start gap-2">
                <Building className="h-6 w-6 text-muted-foreground mt-1" />
                <span className="flex-1">{client.name}</span>
            </Link>
          </CardTitle>
           {client.code && <p className="text-sm text-muted-foreground ml-8 -mt-1">{client.code}</p>}
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-4 flex-grow">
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
        <CardFooter className="flex justify-end gap-2 !p-3 !pt-0 mt-4">
            <Button variant="outline" size="sm" asChild>
                <Link href={`/client-data/${client.id}`}>
                <Eye className="mr-2 h-4 w-4" />
                Preview
                </Link>
            </Button>
            <Button variant="secondary" size="sm" asChild>
                <Link href={`/client-data/${client.id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
                </Link>
            </Button>
            <Button 
                variant="destructive" 
                size="sm" 
                onClick={handleDelete}
                disabled={isDeleting}
            >
                {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                Delete
            </Button>
        </CardFooter>
      </div>
    </Card>
  );
}

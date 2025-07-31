
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { type Client, type ContactPerson } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, User, Mail, Phone, MapPin, Building, Code, Briefcase, Home } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { formatWhatsAppLink } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { useClients } from '@/contexts/client-context';
import { useAuth } from '@/contexts/auth-context';

const ContactPersonCard = ({ contact, clientName }: { contact: ContactPerson; clientName: string }) => (
    <Card>
        <CardHeader>
            <CardTitle className="text-xl">{contact.firstName} {contact.lastName || ''}</CardTitle>
            <CardDescription>{contact.occupation || 'Contact'}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
            {contact.username && <p className="flex items-center gap-2 text-foreground"><User className="h-4 w-4" /> @{contact.username}</p>}
            {contact.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> {contact.email}</p>}
            {contact.phone && 
                <a href={formatWhatsAppLink(contact.phone)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline">
                    <Phone className="h-4 w-4" /> {contact.phone}
                </a>
            }
            {contact.address && <p className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-1" /> {contact.address}</p>}
        </CardContent>
    </Card>
);

export default function ClientPreviewPage() {
  const params = useParams();
  const { clients, loading: clientsLoading } = useClients();
  const { isAdmin } = useAuth();
  const [client, setClient] = useState<Client | null>(null);
  const [pageLoading, setPageLoading] = useState(true);

  const clientId = Array.isArray(params.id) ? params.id[0] : params.id;
  
  useEffect(() => {
    if (!clientsLoading) {
      const foundClient = clients.find(c => c.id === clientId);
      if (foundClient) {
        setClient(foundClient);
      }
      setPageLoading(false);
    }
  }, [clientId, clients, clientsLoading]);

  if (pageLoading) {
    return (
      <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center gap-4 mb-8">
           <Skeleton className="h-10 w-10 rounded-md" />
           <Skeleton className="h-8 w-48" />
        </div>
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-40 w-full" />
            </CardContent>
        </Card>
      </main>
    );
  }

  if (!client) {
    return (
      <main className="flex-1 p-6 md:p-8 flex flex-col items-center justify-center text-center">
        <Building className="w-16 h-16 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Client Not Found</h1>
        <p className="text-muted-foreground mb-4">The client you are looking for does not exist or has been deleted.</p>
        <Button asChild>
          <Link href="/client-data">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Client List
          </Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/client-data">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to client list</span>
            </Link>
          </Button>
          <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Client Preview</h1>
        </div>
        {isAdmin && (
          <Button asChild>
            <Link href={`/client-data/${client.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
        )}
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="bg-primary/10 p-3 rounded-md">
                <Building className="w-6 h-6 text-primary" />
              </div>
              <div>
                <CardTitle className="text-2xl">{client.name}</CardTitle>
                 <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    {client.code && (
                        <CardDescription className="flex items-center gap-1">
                            <Code className="h-4 w-4" /> {client.code}
                        </CardDescription>
                    )}
                    {client.sector && (
                        <CardDescription className="flex items-center gap-1">
                            <Briefcase className="h-4 w-4" /> {client.sector}
                        </CardDescription>
                    )}
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground pl-16">
            {client.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> {client.email}</p>}
            {client.phone && 
              <a href={formatWhatsAppLink(client.phone)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline">
                <Phone className="h-4 w-4" /> {client.phone}
              </a>
            }
            {client.address && <p className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-1" /> {client.address}</p>}
          </CardContent>
        </Card>
        
        {client.contactPersons && client.contactPersons.length > 0 && (
          <Card>
            <CardHeader>
                <CardTitle>Contact Persons</CardTitle>
                <CardDescription>All registered contact persons for {client.name}.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {client.contactPersons.map((contact) => (
                        <ContactPersonCard key={contact.username || contact.email} contact={contact} clientName={client.name} />
                    ))}
                </div>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}

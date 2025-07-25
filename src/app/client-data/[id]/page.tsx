
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { type Client, type ContactPerson, type Folder as FolderType } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pencil, Building, User, Mail, Phone, MapPin, Briefcase, Folder } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { formatWhatsAppLink } from '@/lib/utils';
import { useClients } from '@/contexts/client-context';
import { useFolders } from '@/contexts/folder-context';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


const FolderCard = ({ folder }: { folder: FolderType }) => {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <Link href={`/report-data/archive/${folder.id}`} className="block">
        <CardHeader className="flex-row items-center gap-4">
          <Folder className="w-8 h-8 text-primary" />
          <CardTitle className="text-lg">{folder.name}</CardTitle>
        </CardHeader>
      </Link>
    </Card>
  );
};


export default function ClientPreviewPage() {
  const params = useParams();
  const { clients, loading: clientsLoading } = useClients();
  const { folders, loading: foldersLoading } = useFolders();
  const [client, setClient] = useState<Client | null>(null);

  const clientId = Array.isArray(params.id) ? params.id[0] : params.id;
  const loading = clientsLoading || foldersLoading;

  useEffect(() => {
    if (!loading && clientId) {
      const foundClient = clients.find(c => c.id === clientId);
      if (foundClient) {
        setClient(foundClient);
      }
    }
  }, [clientId, clients, loading]);

  const clientFolders = useMemo(() => {
    if (!client || !folders) return [];
    // A simple heuristic: find folders that match the client's name.
    // A more robust implementation might use a `clientId` field on the folder.
    return folders.filter(f => f.name.toLowerCase().includes(client.name.toLowerCase()));
  }, [client, folders]);

  
  if (loading && !client) {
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
    <>
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/client-data">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to client list</span>
            </Link>
          </Button>
          <div className="flex flex-col">
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">{client.name}</h1>
            <p className="text-muted-foreground">Client Preview</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button asChild>
            <Link href={`/client-data/${client.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
        </div>
      </div>

      <Tabs defaultValue="details">
        <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="folders">Folders ({clientFolders.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="details" className="mt-6">
            <Card id="print-area">
                <CardHeader className="flex-row items-start gap-4">
                    <div className="bg-primary/10 p-3 rounded-md">
                        <Building className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1">
                        <CardTitle className="text-2xl">{client.name}</CardTitle>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    <Separator />
                    <div className="space-y-4">
                        <h3 className="font-semibold flex items-center gap-2"><Building className="w-4 h-4 text-muted-foreground"/> Company Details</h3>
                        <div className="pl-6 text-sm text-muted-foreground space-y-1">
                            {client.address && <p className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-1" /> {client.address}</p>}
                            {client.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> {client.email}</p>}
                            {client.phone && 
                                <a href={formatWhatsAppLink(client.phone)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline">
                                    <Phone className="h-4 w-4" /> {client.phone}
                                </a>
                            }
                            {!client.email && !client.phone && !client.address && <p>No company details provided.</p>}
                        </div>
                    </div>
                    
                    {client.contactPersons && client.contactPersons.length > 0 && (
                        <>
                        <Separator />
                        <div className="space-y-4">
                            <h3 className="font-semibold flex items-center gap-2"><User className="w-4 h-4 text-muted-foreground"/> Contact Persons</h3>
                            <div className="space-y-6">
                            {client.contactPersons.map((contact, index) => (
                                <div key={index} className="pl-6 text-sm relative">
                                    <p className="font-medium text-foreground">{contact.firstName} {contact.lastName || ''}</p>
                                    <div className="text-muted-foreground space-y-1 mt-1">
                                        {contact.occupation && <p className="flex items-center gap-2"><Briefcase className="h-4 w-4" />{contact.occupation}</p>}
                                        {contact.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" />{contact.email}</p>}
                                        {contact.phone && 
                                            <a href={formatWhatsAppLink(contact.phone)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline">
                                                <Phone className="h-4 w-4" />{contact.phone}
                                            </a>
                                        }
                                        {contact.address && <p className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-1" />{contact.address}</p>}
                                    </div>
                                </div>
                            ))}
                            </div>
                        </div>
                        </>
                    )}
                </CardContent>
            </Card>
        </TabsContent>
        <TabsContent value="folders" className="mt-6">
            <Card>
                <CardHeader>
                    <CardTitle>Client Folders</CardTitle>
                    <CardDescription>Folders related to {client.name}.</CardDescription>
                </CardHeader>
                <CardContent>
                    {clientFolders.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {clientFolders.map(folder => (
                                <FolderCard key={folder.id} folder={folder} />
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12 text-muted-foreground">
                            <Folder className="mx-auto h-12 w-12" />
                            <p className="mt-4">No folders found for this client.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </main>
    </>
  );
}

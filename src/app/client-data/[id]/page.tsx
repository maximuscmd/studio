
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { type Client, type ContactPerson } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Printer, Pencil, Building, User, Mail, Phone, MapPin, Briefcase, Send } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { formatWhatsAppLink } from '@/lib/utils';
import { ContactCardDialog } from '@/components/contact-card-dialog';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

export default function ClientPreviewPage() {
  const params = useParams();
  const router = useRouter();
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [contactToShare, setContactToShare] = useState<{client: Client | null, contact: ContactPerson | null}>({ client: null, contact: null });

  const clientId = Array.isArray(params.id) ? params.id[0] : params.id;

  useEffect(() => {
    if (!clientId) {
        setLoading(false);
        return;
    }
    const fetchClient = async () => {
        try {
            const clientDocRef = doc(db, 'clients', clientId);
            const clientDoc = await getDoc(clientDocRef);
            if (clientDoc.exists()) {
              setClient({ id: clientDoc.id, ...clientDoc.data() } as Client);
            } else {
              setClient(null);
            }
        } catch (error) {
            console.error("Error fetching client:", error);
            setClient(null);
        } finally {
            setLoading(false);
        }
    }
    fetchClient();
  }, [clientId]);

  const handlePrint = () => {
    window.print();
  };
  
  if (loading) {
    return (
      <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center gap-4 mb-8">
           <Skeleton className="h-10 w-10 rounded-md" />
           <Skeleton className="h-8 w-48" />
        </div>
        <Card className="print:shadow-none print:border-none">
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
      <div className="flex items-center justify-between gap-4 mb-8 print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/client-data">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to client list</span>
            </Link>
          </Button>
          <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Client Preview</h1>
        </div>
        <div className="flex gap-2">
           <Button variant="outline" onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          <Button asChild>
            <Link href={`/client-data/${client.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
        </div>
      </div>

      <Card id="print-area" className="print:shadow-none print:border-none">
        <CardHeader className="flex-row items-start gap-4">
            <div className="bg-primary/10 p-3 rounded-md print:hidden">
                <Building className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
                <CardTitle className="text-2xl">{client.name}</CardTitle>
                 <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                    {client.code && <span>Code: {client.code}</span>}
                </CardDescription>
            </div>
        </CardHeader>
        <CardContent className="space-y-6">
            <Separator />
            <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2"><Building className="w-4 h-4 text-muted-foreground"/> Company Details</h3>
                <div className="pl-6 text-sm text-muted-foreground space-y-1">
                    {client.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> {client.email}</p>}
                    {client.phone && 
                        <a href={formatWhatsAppLink(client.phone)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline">
                            <Phone className="h-4 w-4" /> {client.phone}
                        </a>
                    }
                    {client.address && <p className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-1" /> {client.address}</p>}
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
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="absolute -top-2 right-0 text-muted-foreground hover:text-primary print:hidden"
                                onClick={() => setContactToShare({ client: client, contact: contact })}
                            >
                                <Send className="h-4 w-4" />
                            </Button>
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

      <style jsx global>{`
        @media print {
            body {
                background: white;
            }
            main {
                padding: 0;
            }
        }
      `}</style>
    </main>
     <ContactCardDialog
      isOpen={!!contactToShare.contact}
      onClose={() => setContactToShare({ client: null, contact: null })}
      client={contactToShare.client}
      contact={contactToShare.contact}
    />
    </>
  );
}

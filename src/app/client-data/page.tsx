'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { PlusCircle, Pencil, Trash2, Home } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getClients, deleteClient } from '@/lib/actions';
import type { Client } from '@/lib/schema';
import { Badge } from '@/components/ui/badge';

export default function ClientDataPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    async function fetchClients() {
      const fetchedClients = await getClients();
      setClients(fetchedClients);
    }
    fetchClients();
  }, []);
  
  const handleDeleteClient = async (clientId: string) => {
    const success = await deleteClient(clientId);
    if (success) {
      setClients(prevClients => prevClients.filter(client => client.id !== clientId));
      toast({
        title: "Client Deleted",
        description: `Client has been successfully deleted.`,
      });
    } else {
      toast({
        title: "Error",
        description: `Could not delete client.`,
        variant: "destructive"
      });
    }
  };

  const getContactPersonName = (client: Client) => {
    if (!client.contactPersons || client.contactPersons.length === 0) {
      return 'N/A';
    }
    const firstContact = client.contactPersons[0];
    const name = [firstContact.firstName, firstContact.lastName].filter(Boolean).join(' ');
    return name || 'N/A';
  }

  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center gap-4 mb-8">
         <Link href="/" passHref>
           <Button variant="outline" size="icon">
             <Home className="h-4 w-4" />
             <span className="sr-only">Home</span>
           </Button>
         </Link>
        <h1 className="font-headline text-3xl font-semibold tracking-tight">Client Information</h1>
      </div>
      <div className="grid gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Client List</CardTitle>
              <CardDescription>Manage your client data here.</CardDescription>
            </div>
            <Button asChild>
              <Link href="/client-data/new">
                <PlusCircle className="mr-2 h-4 w-4" />
                New Client
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {clients.length === 0 ? (
              <p className="text-muted-foreground">No clients added yet. Click "New Client" to get started.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Company Name</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Contact Person</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clients.map((client) => (
                    <TableRow key={client.id}>
                      <TableCell className="font-medium">{client.name}</TableCell>
                      <TableCell>{client.code || 'N/A'}</TableCell>
                      <TableCell>{client.email || 'N/A'}</TableCell>
                      <TableCell>{client.phone || 'N/A'}</TableCell>
                      <TableCell>
                        <div className='flex items-center gap-2'>
                          <span>{getContactPersonName(client)}</span>
                          {client.contactPersons && client.contactPersons.length > 1 && (
                            <Badge variant="secondary">+{client.contactPersons.length - 1}</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Link href={`/client-data/${client.id}/edit`} passHref>
                            <Button variant="ghost" size="icon">
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Edit</span>
                            </Button>
                        </Link>
                         <Button variant="ghost" size="icon" onClick={() => handleDeleteClient(client.id)}>
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

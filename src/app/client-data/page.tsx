'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { PlusCircle, Home, Printer, Trash2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { getClients } from '@/lib/actions';
import type { Client } from '@/lib/schema';
import { ClientCard } from '@/components/client-card';
import { ClientActions } from '@/components/client-actions';

export default function ClientDataPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    async function fetchClients() {
      const fetchedClients = await getClients();
      setClients(fetchedClients);
    }
    fetchClients();
  }, []);

  const handleSelectClient = (clientId: string, isSelected: boolean) => {
    if (isSelected) {
      setSelectedClients(prev => [...prev, clientId]);
    } else {
      setSelectedClients(prev => prev.filter(id => id !== clientId));
    }
  };

  const onClientsDeleted = (deletedClientIds: string[]) => {
    setClients(prevClients => prevClients.filter(client => !deletedClientIds.includes(client.id)));
    setSelectedClients(prevSelected => prevSelected.filter(id => !deletedClientIds.includes(id)));
  };

  const getSelectedClientData = () => {
    return clients.filter(client => selectedClients.includes(client.id));
  };
  
  const handleSelectAll = (isChecked: boolean) => {
    if (isChecked) {
      setSelectedClients(clients.map(c => c.id));
    } else {
      setSelectedClients([]);
    }
  };


  return (
    <main className="flex-1 p-6 md:p-8">
       <div className="flex items-center justify-between gap-4 mb-8">
         <div className="flex items-center gap-4">
            <Link href="/" passHref>
              <Button variant="outline" size="icon">
                <Home className="h-4 w-4" />
                <span className="sr-only">Home</span>
              </Button>
            </Link>
            <h1 className="font-headline text-3xl font-semibold tracking-tight">Client Information</h1>
         </div>
         <Button asChild>
            <Link href="/client-data/new">
              <PlusCircle className="mr-2 h-4 w-4" />
              New Client
            </Link>
          </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Client List</CardTitle>
              <CardDescription>Manage your client data here. Select clients to print or delete.</CardDescription>
            </div>
             {selectedClients.length > 0 && (
                <ClientActions 
                    selectedClients={getSelectedClientData()} 
                    onClientsDeleted={onClientsDeleted}
                />
            )}
          </div>
        </CardHeader>
        <CardContent>
          {clients.length === 0 ? (
            <div className="text-center py-12">
                <p className="text-muted-foreground">No clients added yet.</p>
                <Button asChild className="mt-4">
                <Link href="/client-data/new">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Your First Client
                </Link>
                </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {clients.map((client) => (
                <ClientCard 
                  key={client.id} 
                  client={client}
                  isSelected={selectedClients.includes(client.id)}
                  onSelectChange={handleSelectClient}
                  onClientDeleted={onClientsDeleted}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      <div id="print-area" className="hidden print:block"></div>
    </main>
  );
}

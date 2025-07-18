
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { PlusCircle, Home } from 'lucide-react';
import type { Client } from '@/lib/schema';
import { ClientCard } from '@/components/client-card';
import { ClientActions } from '@/components/client-actions';
import { Skeleton } from '@/components/ui/skeleton';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, orderBy, Timestamp } from 'firebase/firestore';


export default function ClientDataPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const clientsQuery = query(collection(db, 'clients'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(clientsQuery, (querySnapshot) => {
        const clientsData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: data.createdAt ? (data.createdAt as Timestamp).toDate() : undefined,
                updatedAt: data.updatedAt ? (data.updatedAt as Timestamp).toDate() : undefined,
            } as Client
        });
        setClients(clientsData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching clients:", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);


  const handleSelectClient = (clientId: string, isSelected: boolean) => {
    if (isSelected) {
      setSelectedClients(prev => [...prev, clientId]);
    } else {
      setSelectedClients(prev => prev.filter(id => id !== clientId));
    }
  };
  
  const getSelectedClientData = () => {
    return clients.filter(client => selectedClients.includes(client.id));
  };
  
  const renderLoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {[...Array(8)].map((_, i) => (
        <Card key={i}>
          <CardHeader className="pt-12">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );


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
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Client Information</h1>
         </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Client List</CardTitle>
              <CardDescription>Manage your client data here. Select clients to print or delete.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
                {selectedClients.length > 0 && (
                    <ClientActions 
                        selectedClients={getSelectedClientData()} 
                        onClientsDeleted={() => setSelectedClients([])}
                    />
                )}
                <Button asChild>
                    <Link href="/client-data/new">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        New Client
                    </Link>
                </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
             renderLoadingSkeleton()
          ) : clients.length === 0 ? (
            <div className="text-center py-12">
                <p className="text-muted-foreground">No clients added yet. Click "New Client" to get started.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {clients.map((client) => (
                <ClientCard 
                  key={client.id} 
                  client={client}
                  isSelected={selectedClients.includes(client.id)}
                  onSelectChange={handleSelectClient}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}


'use client';

import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { PlusCircle, Home } from 'lucide-react';
import { ClientCard } from '@/components/client-card';
import { Skeleton } from '@/components/ui/skeleton';
import { useClients } from '@/contexts/client-context';

export default function ClientDataPage() {
  const { clients, loading } = useClients();
  
  const renderLoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {[...Array(8)].map((_, i) => (
        <Card key={i}>
          <CardHeader className="pt-6">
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
              <CardDescription>Manage your client data here.</CardDescription>
            </div>
            <Button asChild>
                <Link href="/client-data/new">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    New Client
                </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading && clients.length === 0 ? (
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
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}


'use client';

import { useReducer, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { PlusCircle, Home } from 'lucide-react';
import { ClientCard } from '@/components/client-card';
import { ClientActions } from '@/components/client-actions';
import { Skeleton } from '@/components/ui/skeleton';
import { useClients } from '@/contexts/client-context';
import type { Client } from '@/lib/schema';

const LOCAL_STORAGE_KEY = 'selectedClientIds';

type State = {
  selectedClientIds: Set<string>;
};

type Action =
  | { type: 'TOGGLE_CLIENT'; clientId: string }
  | { type: 'SET_STATE'; state: Pick<State, 'selectedClientIds'> }
  | { type: 'RESET' };

function selectionReducer(state: State, action: Action): State {
  switch (action.type) {
    case 'TOGGLE_CLIENT': {
      const newSelectedClientIds = new Set(state.selectedClientIds);
      if (newSelectedClientIds.has(action.clientId)) {
        newSelectedClientIds.delete(action.clientId);
      } else {
        newSelectedClientIds.add(action.clientId);
      }
      return { ...state, selectedClientIds: newSelectedClientIds };
    }
    case 'SET_STATE': {
      return { ...state, selectedClientIds: action.state.selectedClientIds };
    }
    case 'RESET': {
      return { ...state, selectedClientIds: new Set() };
    }
    default:
      return state;
  }
}

export default function ClientDataPage() {
  const { clients, loading } = useClients();
  const [state, dispatch] = useReducer(selectionReducer, { selectedClientIds: new Set() });

  useEffect(() => {
    try {
        const storedIds = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (storedIds) {
            dispatch({ type: 'SET_STATE', state: { selectedClientIds: new Set(JSON.parse(storedIds)) } });
        }
    } catch (error) {
        console.error("Failed to parse selected clients from localStorage", error);
    }
  }, []);

  useEffect(() => {
    try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(Array.from(state.selectedClientIds)));
    } catch (error) {
        console.error("Failed to save selected clients to localStorage", error);
    }
  }, [state.selectedClientIds]);
  
  const handleSelectClient = (clientId: string) => {
    dispatch({ type: 'TOGGLE_CLIENT', clientId });
  };
  
  const getSelectedClientData = (): Client[] => {
    return clients.filter(client => state.selectedClientIds.has(client.id));
  };
  
  const onActionComplete = () => {
    dispatch({ type: 'RESET' });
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

  const selectedClientsData = getSelectedClientData();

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
                {state.selectedClientIds.size > 0 && (
                    <ClientActions 
                        selectedClients={selectedClientsData} 
                        onClientsDeleted={onActionComplete}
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
                  isSelected={state.selectedClientIds.has(client.id)}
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

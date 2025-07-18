
'use client';

import { useReducer, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { PlusCircle, Home } from 'lucide-react';
import { EngineerCard } from '@/components/engineer-card';
import { EngineerActions } from '@/components/engineer-actions';
import { Skeleton } from '@/components/ui/skeleton';
import { useEngineers } from '@/contexts/engineer-context';
import type { Engineer } from '@/lib/schema';

const LOCAL_STORAGE_KEY = 'selectedEngineerIds';

type State = {
  selectedEngineerIds: Set<string>;
};

type Action =
  | { type: 'TOGGLE_ENGINEER'; engineerId: string }
  | { type: 'SET_STATE'; state: Pick<State, 'selectedEngineerIds'> }
  | { type: 'RESET' };

function selectionReducer(state: State, action: Action): State {
  switch (action.type) {
    case 'TOGGLE_ENGINEER': {
      const newSelectedIds = new Set(state.selectedEngineerIds);
      if (newSelectedIds.has(action.engineerId)) {
        newSelectedIds.delete(action.engineerId);
      } else {
        newSelectedIds.add(action.engineerId);
      }
      return { ...state, selectedEngineerIds: newSelectedIds };
    }
    case 'SET_STATE': {
        return { ...state, selectedEngineerIds: action.state.selectedEngineerIds };
    }
    case 'RESET': {
      return { ...state, selectedEngineerIds: new Set() };
    }
    default:
      return state;
  }
}

export default function EngineerDataPage() {
  const { engineers, loading } = useEngineers();
  const [state, dispatch] = useReducer(selectionReducer, { selectedEngineerIds: new Set() });

  useEffect(() => {
    try {
        const storedIds = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (storedIds) {
            dispatch({ type: 'SET_STATE', state: { selectedEngineerIds: new Set(JSON.parse(storedIds)) } });
        }
    } catch (error) {
        console.error("Failed to parse selected engineers from localStorage", error);
    }
  }, []);

  useEffect(() => {
    try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(Array.from(state.selectedEngineerIds)));
    } catch (error) {
        console.error("Failed to save selected engineers to localStorage", error);
    }
  }, [state.selectedEngineerIds]);

  const handleSelectEngineer = (engineerId: string) => {
    dispatch({ type: 'TOGGLE_ENGINEER', engineerId });
  };
  
  const getSelectedEngineerData = (): Engineer[] => {
    return engineers.filter(engineer => state.selectedEngineerIds.has(engineer.id));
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

  const selectedEngineersData = getSelectedEngineerData();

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
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Engineer Data</h1>
         </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Engineer List</CardTitle>
              <CardDescription>Manage your engineer data here. Select engineers to print or delete.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
                {state.selectedEngineerIds.size > 0 && (
                    <EngineerActions 
                        selectedEngineers={selectedEngineersData} 
                        onEngineersDeleted={onActionComplete}
                    />
                )}
                <Button asChild>
                    <Link href="/engineer-data/new">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        New Engineer
                    </Link>
                </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading && engineers.length === 0 ? (
             renderLoadingSkeleton()
          ) : engineers.length === 0 ? (
            <div className="text-center py-12">
                <p className="text-muted-foreground">No engineers added yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {engineers.map((engineer) => (
                <EngineerCard 
                  key={engineer.id} 
                  engineer={engineer}
                  isSelected={state.selectedEngineerIds.has(engineer.id)}
                  onSelectChange={handleSelectEngineer}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      <div id="print-area-engineers" className="hidden print:block"></div>
    </main>
  );
}

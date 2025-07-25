
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Home, Loader2, Trash2, AlertTriangle, DatabaseZap } from 'lucide-react';
import { clear as clearIdb, keys as idbKeys, delMany } from 'idb-keyval';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

const dataTypes = [
    { id: 'jobReports', label: 'Job Reports', prefix: 'report-' },
    { id: 'expenseReports', label: 'Expense Reports', prefix: 'expense-report-' },
    { id: 'archivedPdfs', label: 'Archived PDFs', prefix: 'archived-pdf-' },
    { id: 'folders', label: 'Folders', prefix: 'folder-' },
    { id: 'registrationRequests', label: 'Registration Requests', prefix: 'registration-request-' },
] as const;

type DataType = typeof dataTypes[number]['id'];

export default function SystemPage() {
    const [isLoading, setIsLoading] = useState(false);
    const [selectedData, setSelectedData] = useState<Set<DataType>>(new Set());
    const { toast } = useToast();
    const router = useRouter();

    const handleCheckboxChange = (dataTypeId: DataType, checked: boolean) => {
        setSelectedData(prev => {
            const newSet = new Set(prev);
            if (checked) {
                newSet.add(dataTypeId);
            } else {
                newSet.delete(dataTypeId);
            }
            return newSet;
        });
    };
    
    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedData(new Set(dataTypes.map(dt => dt.id)));
        } else {
            setSelectedData(new Set());
        }
    }
    
    const selectedLabels = Array.from(selectedData).map(id => dataTypes.find(dt => dt.id === id)?.label).filter(Boolean);

    const handleClearData = async () => {
        setIsLoading(true);
        try {
            const prefixesToDelete = Array.from(selectedData).map(id => dataTypes.find(dt => dt.id === id)?.prefix).filter(Boolean);
            
            if (prefixesToDelete.length === 0) {
                 toast({ title: 'No Data Selected', description: 'Please select at least one data type to clear.', variant: 'destructive' });
                 setIsLoading(false);
                 return;
            }

            const allKeys = await idbKeys();
            const keysToDelete = allKeys.filter(key => 
                typeof key === 'string' && prefixesToDelete.some(prefix => key.startsWith(prefix))
            );
            
            if (keysToDelete.length > 0) {
              await delMany(keysToDelete);
            }
            
            toast({
                title: 'Data Cleared',
                description: `${selectedLabels.join(', ')} have been successfully cleared.`,
            });
            
            setSelectedData(new Set());
            // Force reload contexts by navigating
            router.push('/');

        } catch (error) {
            console.error("Error clearing data:", error);
            toast({
                title: 'Error',
                description: 'Failed to clear application data.',
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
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
                    <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">System Settings</h1>
                </div>
            </div>

            <Card className="max-w-2xl">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><DatabaseZap className="h-5 w-5" />System Data Management</CardTitle>
                    <CardDescription>
                        Select specific data types to clear from the application storage. This action is permanent and cannot be undone. 
                        Master data (Clients, Engineers, Branding) will not be affected.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-4 rounded-lg border p-4">
                        <h3 className="font-semibold">Select data to clear:</h3>
                        <div className="items-center flex space-x-2">
                             <Checkbox 
                                id="select-all" 
                                checked={selectedData.size === dataTypes.length}
                                onCheckedChange={handleSelectAll}
                             />
                             <Label htmlFor="select-all" className="font-bold">Select All Transactional Data</Label>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pl-6">
                            {dataTypes.map(dataType => (
                                <div key={dataType.id} className="items-top flex space-x-2">
                                    <Checkbox 
                                        id={dataType.id} 
                                        checked={selectedData.has(dataType.id)}
                                        onCheckedChange={(checked) => handleCheckboxChange(dataType.id, !!checked)}
                                    />
                                    <div className="grid gap-1.5 leading-none">
                                        <Label htmlFor={dataType.id}>{dataType.label}</Label>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex items-center justify-end rounded-lg p-4 bg-muted">
                         <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" disabled={isLoading || selectedData.size === 0}>
                                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                                    Clear Selected Data ({selectedData.size})
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle className="flex items-center gap-2"><AlertTriangle className="h-6 w-6 text-destructive" /> Are you absolutely sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This will permanently delete the following data categories: 
                                        <strong className="block my-2 text-foreground">{selectedLabels.join(', ')}</strong>
                                        This action cannot be undone.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleClearData}>
                                    Yes, delete the data
                                </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}

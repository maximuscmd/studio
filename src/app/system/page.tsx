
'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Home, Loader2, Trash2, AlertTriangle, DatabaseZap, ChevronDown } from 'lucide-react';
import { delMany, keys } from 'idb-keyval';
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
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import { useReports } from '@/contexts/report-context';
import { useExpenseReports } from '@/contexts/expense-report-context';
import { usePdfArchive } from '@/contexts/pdf-archive-context';
import { useFolders } from '@/contexts/folder-context';
import { useRegistrationRequests } from '@/contexts/registration-request-context';
import { safeFormatDate } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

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

    // Fetch all data for preview
    const { reports: jobReports, loading: jobReportsLoading } = useReports();
    const { reports: expenseReports, loading: expenseReportsLoading } = useExpenseReports();
    const { pdfs, loading: pdfsLoading } = usePdfArchive();
    const { folders, loading: foldersLoading } = useFolders();
    const { requests, loading: requestsLoading } = useRegistrationRequests();
    
    const dataSources = useMemo(() => ({
        jobReports,
        expenseReports,
        archivedPdfs: pdfs,
        folders,
        registrationRequests: requests,
    }), [jobReports, expenseReports, pdfs, folders, requests]);

    const isDataLoading = jobReportsLoading || expenseReportsLoading || pdfsLoading || foldersLoading || requestsLoading;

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

            const allKeys = await keys();
            const keysToDelete = allKeys.filter(key => 
                typeof key === 'string' && prefixesToDelete.some(prefix => key.startsWith(prefix))
            );
            
            if (keysToDelete.length > 0) {
              await delMany(keysToDelete);
            }
            
            toast({
                title: 'Data Cleared',
                description: `${selectedLabels.join(', ')} have been successfully cleared. The page will now reload.`,
            });
            
            setSelectedData(new Set());
            // Force reload contexts by navigating
            window.location.reload();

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

            <Card className="max-w-4xl">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><DatabaseZap className="h-5 w-5" />System Data Management</CardTitle>
                    <CardDescription>
                        Select specific data types to clear from the application storage. This action is permanent and cannot be undone. 
                        Master data (Clients, Engineers, Branding) will not be affected.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-4 rounded-lg border p-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-semibold">Select data to clear:</h3>
                             <div className="items-center flex space-x-2">
                                <Checkbox 
                                    id="select-all" 
                                    checked={selectedData.size === dataTypes.length && dataTypes.length > 0}
                                    onCheckedChange={handleSelectAll}
                                />
                                <Label htmlFor="select-all" className="font-bold">Select All</Label>
                            </div>
                        </div>
                       
                        <Accordion type="multiple" className="w-full">
                            {dataTypes.map(dataType => {
                                const items = dataSources[dataType.id] || [];
                                const itemCount = items.length;
                                const isChecked = selectedData.has(dataType.id);

                                return (
                                    <AccordionItem value={dataType.id} key={dataType.id}>
                                        <div className="flex items-center gap-2 border-b">
                                            <Checkbox
                                                id={dataType.id}
                                                checked={isChecked}
                                                onCheckedChange={(checked) => handleCheckboxChange(dataType.id, !!checked)}
                                                className="ml-4"
                                            />
                                            <AccordionTrigger className="flex-1 border-b-0 hover:no-underline">
                                                <div className="flex justify-between w-full">
                                                    <Label htmlFor={dataType.id} className={`cursor-pointer ${isChecked ? 'text-foreground' : ''}`}>{dataType.label}</Label>
                                                    <span className="text-sm text-muted-foreground pr-2">{itemCount} item(s)</span>
                                                </div>
                                            </AccordionTrigger>
                                        </div>
                                        <AccordionContent>
                                            <ScrollArea className="h-48">
                                                <div className="p-4 pt-2 text-sm text-muted-foreground">
                                                    {isDataLoading ? <Loader2 className="mx-auto my-4 h-6 w-6 animate-spin" /> :
                                                     itemCount > 0 ? (
                                                        <ul className="space-y-2">
                                                            {items.map((item: any) => (
                                                                <li key={item.id} className="flex justify-between items-center text-xs p-2 rounded-md bg-muted/50">
                                                                    <span>{item.title || item.name || `Request by ${item.firstName}`}</span>
                                                                    <span>{safeFormatDate(item.createdAt, 'dd-MMM-yyyy')}</span>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                     ) : (
                                                        <p className="text-center italic py-4">No data to display in this category.</p>
                                                     )}
                                                </div>
                                            </ScrollArea>
                                        </AccordionContent>
                                    </AccordionItem>
                                )
                            })}
                        </Accordion>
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
                                        This will permanently delete all items in the following categories: 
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

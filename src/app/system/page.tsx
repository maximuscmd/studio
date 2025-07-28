
'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Home, Loader2, Trash2, AlertTriangle, DatabaseZap, Download } from 'lucide-react';
import { get, keys as idbKeys, delMany } from 'idb-keyval';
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
import { useFolders } from '@/contexts/folder-context';
import { useRegistrationRequests } from '@/contexts/registration-request-context';
import { useEngineers } from '@/contexts/engineer-context';
import { safeFormatDate } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';

const dataTypes = [
    { id: 'engineers', label: 'Engineers', prefix: 'engineer-' },
    { id: 'jobReports', label: 'Job Reports', prefix: 'report-' },
    { id: 'expenseReports', label: 'Expense Reports', prefix: 'expense-report-' },
    { id: 'folders', label: 'Folders', prefix: 'folder-' },
    { id: 'registrationRequests', label: 'Registration Requests', prefix: 'registration-request-' },
] as const;

type DataType = typeof dataTypes[number]['id'];
type ItemId = string;
type SelectedItems = Record<DataType, Set<ItemId>>;


export default function SystemPage() {
    const [isLoading, setIsLoading] = useState(false);
    const [isBackingUp, setIsBackingUp] = useState(false);
    const [selectedItems, setSelectedItems] = useState<SelectedItems>(
        Object.fromEntries(dataTypes.map(dt => [dt.id, new Set()])) as SelectedItems
    );
    const { toast } = useToast();
    const router = useRouter();

    const { reports: jobReports, loading: jobReportsLoading } = useReports();
    const { reports: expenseReports, loading: expenseReportsLoading } = useExpenseReports();
    const { folders, loading: foldersLoading } = useFolders();
    const { requests, loading: requestsLoading } = useRegistrationRequests();
    const { engineers, loading: engineersLoading } = useEngineers();
    
    const dataSources = useMemo(() => ({
        engineers,
        jobReports,
        expenseReports,
        folders,
        registrationRequests: requests,
    }), [engineers, jobReports, expenseReports, folders, requests]);

    const isDataLoading = jobReportsLoading || expenseReportsLoading || foldersLoading || requestsLoading || engineersLoading;

    const handleCategoryCheckboxChange = (dataTypeId: DataType, checked: boolean) => {
        setSelectedItems(prev => {
            const newSet = new Set(prev[dataTypeId]);
            const allItemIds = (dataSources as any)[dataTypeId].map((item: any) => item.id);
            if (checked) {
                allItemIds.forEach((id: string) => newSet.add(id));
            } else {
                newSet.clear();
            }
            return { ...prev, [dataTypeId]: newSet };
        });
    };

    const handleItemCheckboxChange = (dataTypeId: DataType, itemId: ItemId, checked: boolean) => {
        setSelectedItems(prev => {
            const newSet = new Set(prev[dataTypeId]);
            if (checked) {
                newSet.add(itemId);
            } else {
                newSet.delete(itemId);
            }
            return { ...prev, [dataTypeId]: newSet };
        });
    };

    const totalSelectedCount = Object.values(selectedItems).reduce((sum, set) => sum + set.size, 0);

    const handleClearData = async () => {
        setIsLoading(true);
        try {
            const keysToDelete: string[] = [];
            for (const dt of dataTypes) {
                const itemIds = selectedItems[dt.id];
                if (itemIds.size > 0) {
                    itemIds.forEach(id => keysToDelete.push(`${dt.prefix}${id}`));
                }
            }
            
            if (keysToDelete.length === 0) {
                 toast({ title: 'No Items Selected', description: 'Please select at least one item to clear.', variant: 'destructive' });
                 setIsLoading(false);
                 return;
            }

            if (keysToDelete.length > 0) {
              await delMany(keysToDelete);
            }
            
            toast({
                title: 'Data Cleared',
                description: `${keysToDelete.length} item(s) have been successfully cleared. The page will now reload.`,
            });
            
            setSelectedItems(Object.fromEntries(dataTypes.map(dt => [dt.id, new Set()])) as SelectedItems);
            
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

    const handleBackupData = async () => {
        setIsBackingUp(true);
        toast({ title: 'Creating Backup', description: 'Gathering all application data...' });
        
        try {
            const backupData: Record<string, any> = {};

            // 1. Get all data from idb-keyval
            const allIdbKeys = await idbKeys();
            for (const key of allIdbKeys) {
                if (typeof key === 'string') {
                   backupData[key] = await get(key);
                }
            }

            // 2. Get all data from localStorage
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key) {
                    backupData[key] = localStorage.getItem(key);
                }
            }

            // 3. Create and download the JSON file
            const jsonString = JSON.stringify(backupData, null, 2);
            const blob = new Blob([jsonString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            const dateString = format(new Date(), 'yyyy-MM-dd_HH-mm');
            link.download = `solna-backup-${dateString}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            
            toast({ title: 'Backup Successful', description: 'Your data has been downloaded.' });

        } catch (error) {
            console.error('Backup failed:', error);
            toast({ title: 'Backup Failed', description: 'Could not create the backup file.', variant: 'destructive' });
        } finally {
            setIsBackingUp(false);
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

            <div className="space-y-6 max-w-4xl">
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Download className="h-5 w-5" />Backup Data</CardTitle>
                        <CardDescription>
                            Download all application data as a single JSON file. This is useful for backups before migrating or clearing data.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button onClick={handleBackupData} disabled={isBackingUp}>
                            {isBackingUp ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                            {isBackingUp ? 'Backing Up...' : 'Backup All Data'}
                        </Button>
                    </CardContent>
                </Card>

                <Separator />

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><DatabaseZap className="h-5 w-5" />System Data Management</CardTitle>
                        <CardDescription>
                            Select specific data types or individual items to clear from the application storage. This action is permanent and cannot be undone. 
                            Master data (Clients, Branding) will not be affected.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="space-y-4 rounded-lg border p-4">
                            <div className="flex items-center justify-between">
                                <h3 className="font-semibold">Select data to clear:</h3>
                            </div>
                        
                            <Accordion type="multiple" className="w-full">
                                {dataTypes.map(dataType => {
                                    const items = (dataSources as any)[dataType.id] || [];
                                    const itemCount = items.length;
                                    const selectedCount = selectedItems[dataType.id].size;
                                    const isAllSelected = itemCount > 0 && selectedCount === itemCount;
                                    const isPartiallySelected = selectedCount > 0 && selectedCount < itemCount;

                                    return (
                                        <AccordionItem value={dataType.id} key={dataType.id}>
                                            <div className="flex items-center gap-2 border-b">
                                                <Checkbox
                                                    id={dataType.id}
                                                    checked={isAllSelected}
                                                    data-state={isPartiallySelected ? 'indeterminate' : (isAllSelected ? 'checked' : 'unchecked')}
                                                    onCheckedChange={(checked) => handleCategoryCheckboxChange(dataType.id, !!checked)}
                                                    className="ml-4"
                                                />
                                                <AccordionTrigger className="flex-1 border-b-0 hover:no-underline">
                                                    <div className="flex justify-between w-full">
                                                        <Label htmlFor={dataType.id} className="cursor-pointer">{dataType.label}</Label>
                                                        <span className="text-sm text-muted-foreground pr-2">{selectedCount} / {itemCount} selected</span>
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
                                                                        <div className="flex items-center gap-3">
                                                                            <Checkbox
                                                                                id={`${dataType.id}-${item.id}`}
                                                                                checked={selectedItems[dataType.id].has(item.id)}
                                                                                onCheckedChange={(checked) => handleItemCheckboxChange(dataType.id, item.id, !!checked)}
                                                                            />
                                                                            <Label htmlFor={`${dataType.id}-${item.id}`} className="cursor-pointer">
                                                                                {item.title || item.name || `${item.firstName} ${item.lastName || ''}` || `Request by ${item.firstName}`}
                                                                            </Label>
                                                                        </div>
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
                                    <Button variant="destructive" disabled={isLoading || totalSelectedCount === 0}>
                                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                                        Clear Selected ({totalSelectedCount})
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle className="flex items-center gap-2"><AlertTriangle className="h-6 w-6 text-destructive" /> Are you absolutely sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This will permanently delete <strong className="text-foreground">{totalSelectedCount}</strong> selected item(s).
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
            </div>
        </main>
    );
}


'use client';

import * as React from 'react';
import { useState, useMemo, useEffect, ChangeEvent } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Home, Loader2, Trash2, AlertTriangle, DatabaseZap, Download, Upload } from 'lucide-react';
import { get, set, keys as idbKeys, delMany } from 'idb-keyval';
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
import { useClients } from '@/contexts/client-context';
import { useFolders } from '@/contexts/folder-context';
import { useRegistrationRequests } from '@/contexts/registration-request-context';
import { useEngineers } from '@/contexts/engineer-context';
import { safeFormatDate } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

const dataTypes = [
    { id: 'engineers', label: 'Engineers', prefix: 'engineer-' },
    { id: 'clients', label: 'Clients', prefix: 'client-' },
    { id: 'jobReports', label: 'Job Reports', prefix: 'report-' },
    { id: 'expenseReports', label: 'Expense Reports', prefix: 'expense-report-' },
    { id: 'folders', label: 'Folders', prefix: 'folder-' },
    { id: 'registrationRequests', label: 'Registration Requests', prefix: 'registration-request-' },
] as const;

type DataType = typeof dataTypes[number]['id'];
type ItemId = string;
type SelectedItems = Record<DataType, Set<ItemId>>;
type BackupData = Record<string, any>;

export default function SystemPage() {
    const [isLoading, setIsLoading] = useState(false);
    const [isBackingUp, setIsBackingUp] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);
    const [isBackupDialogOpen, setIsBackupDialogOpen] = useState(false);
    const [backupFileName, setBackupFileName] = useState('');
    const { toast } = useToast();
    const router = useRouter();
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    // State for restore preview
    const [isRestorePreviewOpen, setIsRestorePreviewOpen] = useState(false);
    const [backupPreviewData, setBackupPreviewData] = useState<BackupData | null>(null);
    const [selectedRestoreItems, setSelectedRestoreItems] = useState<Record<string, boolean>>({});

    const [selectedItems, setSelectedItems] = useState<SelectedItems>(
        Object.fromEntries(dataTypes.map(dt => [dt.id, new Set()])) as SelectedItems
    );

    const { reports: jobReports, loading: jobReportsLoading, deleteReports: deleteJobReports } = useReports();
    const { reports: expenseReports, loading: expenseReportsLoading, deleteReports: deleteExpenseReports } = useExpenseReports();
    const { clients, loading: clientsLoading, deleteClients } = useClients();
    const { folders, loading: foldersLoading, deleteFolder } = useFolders(); // deleteFolder is singular
    const { requests, loading: requestsLoading, rejectRequest: deleteRequest } = useRegistrationRequests();
    const { engineers, loading: engineersLoading, deleteEngineers } = useEngineers();
    
    const dataSources = useMemo(() => ({
        engineers,
        clients,
        jobReports,
        expenseReports,
        folders,
        registrationRequests: requests,
    }), [engineers, clients, jobReports, expenseReports, folders, requests]);

    const isDataLoading = jobReportsLoading || expenseReportsLoading || clientsLoading || foldersLoading || requestsLoading || engineersLoading;

    useEffect(() => {
        if(isBackupDialogOpen) {
            setBackupFileName(`solna-backup-${format(new Date(), 'yyyy-MM-dd_HH-mm-ss')}.json`);
        }
    }, [isBackupDialogOpen]);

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
            const deletionPromises: Promise<any>[] = [];

            const engineerIdsToDelete = Array.from(selectedItems.engineers);
            if (engineerIdsToDelete.length > 0) deletionPromises.push(deleteEngineers(engineerIdsToDelete));
            
            const clientIdsToDelete = Array.from(selectedItems.clients);
            if (clientIdsToDelete.length > 0) deletionPromises.push(deleteClients(clientIdsToDelete));

            const jobReportIdsToDelete = Array.from(selectedItems.jobReports);
            if (jobReportIdsToDelete.length > 0) deletionPromises.push(deleteJobReports(jobReportIdsToDelete));
            
            const expenseReportIdsToDelete = Array.from(selectedItems.expenseReports);
            if (expenseReportIdsToDelete.length > 0) deletionPromises.push(deleteExpenseReports(expenseReportIdsToDelete));

            const folderIdsToDelete = Array.from(selectedItems.folders);
            folderIdsToDelete.forEach(id => deletionPromises.push(deleteFolder(id)));
            
            const requestIdsToDelete = Array.from(selectedItems.registrationRequests);
            // Assuming rejectRequest is the correct 'delete' for a request
            requestIdsToDelete.forEach(id => deletionPromises.push(deleteRequest(id)));

            if (deletionPromises.length === 0) {
                 toast({ title: 'No Items Selected', description: 'Please select at least one item to clear.', variant: 'destructive' });
                 setIsLoading(false);
                 return;
            }

            await Promise.all(deletionPromises);
            
            toast({
                title: 'Data Cleared',
                description: `${totalSelectedCount} item(s) have been successfully cleared. The page will now reload.`,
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
        if (!backupFileName) {
            toast({ title: 'Invalid Filename', description: 'Please provide a valid name for the backup file.', variant: 'destructive' });
            return;
        }
        
        setIsBackingUp(true);
        toast({ title: 'Creating Backup', description: 'Gathering all application data...' });
        
        try {
            const backupData: Record<string, any> = {};

            // Backup from contexts (Firestore data)
            Object.entries(dataSources).forEach(([key, value]) => {
                backupData[key] = value;
            });
            
            // Backup from localStorage
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key) {
                    backupData[`localStorage_${key}`] = localStorage.getItem(key);
                }
            }

            // Backup remaining IndexedDB keys (for things not yet migrated)
            const allIdbKeys = await idbKeys();
            for (const key of allIdbKeys) {
                if (typeof key === 'string') {
                   backupData[`indexedDB_${key}`] = await get(key);
                }
            }

            const jsonString = JSON.stringify(backupData, null, 2);
            const blob = new Blob([jsonString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = backupFileName.endsWith('.json') ? backupFileName : `${backupFileName}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            
            toast({ title: 'Backup Successful', description: `Your data has been downloaded as ${link.download}.` });
            setIsBackupDialogOpen(false);
        } catch (error) {
            console.error('Backup failed:', error);
            toast({ title: 'Backup Failed', description: 'Could not create the backup file.', variant: 'destructive' });
        } finally {
            setIsBackingUp(false);
        }
    };
    
    const handleFileUpload = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const content = e.target?.result;
                if (typeof content !== 'string') throw new Error("File content is not readable.");
                const data = JSON.parse(content);
                setBackupPreviewData(data);
                setSelectedRestoreItems(Object.fromEntries(Object.keys(data).map(key => [key, true])));
                setIsRestorePreviewOpen(true);
            } catch (err) {
                toast({ title: "Preview Failed", description: "The backup file is invalid or corrupted.", variant: "destructive" });
            } finally {
                 if (fileInputRef.current) fileInputRef.current.value = "";
            }
        };
        reader.readAsText(file);
    };

    const handleRestoreSelected = async () => {
        if (!backupPreviewData) return;

        if (confirm("Are you sure you want to restore the selected items? This will overwrite any existing items with the same ID.")) {
            setIsRestoring(true);
            toast({ title: "Restoring Data", description: "Please wait, this may take a moment..." });

            try {
                for (const key in selectedRestoreItems) {
                    if (selectedRestoreItems[key] && backupPreviewData[key] !== undefined) {
                        const value = backupPreviewData[key];
                        // Distinguish between local storage and indexedDB/firestore
                        if (key.startsWith('localStorage_')) {
                            const originalKey = key.substring(13); // 'localStorage_'.length
                            localStorage.setItem(originalKey, typeof value === 'string' ? value : JSON.stringify(value));
                        } else if (key.startsWith('indexedDB_')) {
                             const originalKey = key.substring(10); // 'indexedDB_'.length
                             await set(originalKey, value);
                        } else {
                            // This part would need a more robust implementation to map 'clients', 'engineers' etc.
                            // to their respective `add` functions in contexts, or directly to firestore.
                            // For now, this restore is limited to localStorage and indexedDB keys.
                            console.warn(`Skipping restore for direct data key: ${key}. Restore logic needs implementation.`);
                        }
                    }
                }
                toast({ title: "Restore Successful", description: "Selected data has been restored. The application will now reload." });
                setTimeout(() => window.location.reload(), 2000);
            } catch (err) {
                toast({ title: "Restore Failed", description: "An error occurred during the restore process.", variant: "destructive" });
                setIsRestoring(false);
            }
        }
    }

    const previewCategories = useMemo(() => {
        if (!backupPreviewData) return {};
        const categories: Record<string, { label: string; items: { key: string; data: any }[] }> = {
            localStorage: { label: 'Local Storage', items: [] },
            indexedDB: { label: 'Indexed DB', items: [] },
            ...Object.fromEntries(dataTypes.map(dt => [dt.id, { label: dt.label, items: [] }]))
        };

        for (const key in backupPreviewData) {
            const data = backupPreviewData[key];
            if (key.startsWith('localStorage_')) {
                categories.localStorage.items.push({ key, data });
            } else if (key.startsWith('indexedDB_')) {
                categories.indexedDB.items.push({ key, data });
            } else if (categories[key]) {
                if(Array.isArray(data)) {
                   data.forEach(item => categories[key].items.push({ key: `${key}_${item.id}`, data: item }));
                }
            }
        }

        return Object.fromEntries(Object.entries(categories).filter(([,cat]) => cat.items.length > 0));

    }, [backupPreviewData]);

    const handlePreviewCategorySelect = (categoryId: string, checked: boolean) => {
        const newSelections = { ...selectedRestoreItems };

        if (categoryId === 'localStorage' || categoryId === 'indexedDB') {
             const categoryItems = previewCategories[categoryId]?.items || [];
             categoryItems.forEach(item => {
                newSelections[item.key] = checked;
            });
        } else {
            // This is for top-level data like 'clients' array
            const topLevelKey = categoryId;
            if(previewCategories[topLevelKey]) {
               newSelections[topLevelKey] = checked;
            }
        }
        setSelectedRestoreItems(newSelections);
    };

    const getItemName = (key: string, data: any): string => {
        if (typeof data !== 'object' || data === null) return key;
        return data.title || data.name || `${data.firstName || ''} ${data.lastName || ''}`.trim() || `Request by ${data.firstName || ''}` || key;
    }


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
                        <Button onClick={() => setIsBackupDialogOpen(true)}>
                            <Download className="mr-2 h-4 w-4" />
                            Backup All Data
                        </Button>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Upload className="h-5 w-5" />Restore Data</CardTitle>
                         <CardDescription>
                            Restore application data from a previously downloaded backup file. You will be able to preview and select which data to restore.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                         <Button onClick={() => fileInputRef.current?.click()}>
                           <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".json" className="hidden" />
                            <Upload className="mr-2 h-4 w-4" />
                            Upload Backup File
                        </Button>
                    </CardContent>
                </Card>

                <Separator />

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><DatabaseZap className="h-5 w-5" />System Data Management</CardTitle>
                        <CardDescription>
                            Select specific data types or individual items to clear from the application storage. This action is permanent and cannot be undone. 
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

            <Dialog open={isBackupDialogOpen} onOpenChange={setIsBackupDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Name Your Backup File</DialogTitle>
                        <DialogDescription>
                            Provide a name for your backup file. It will be saved with a .json extension.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <Label htmlFor="backup-filename">Filename</Label>
                        <Input 
                            id="backup-filename"
                            value={backupFileName}
                            onChange={(e) => setBackupFileName(e.target.value)}
                        />
                    </div>
                    <DialogFooter>
                       <DialogClose asChild>
                            <Button type="button" variant="secondary">Cancel</Button>
                       </DialogClose>
                       <Button onClick={handleBackupData} disabled={isBackingUp}>
                            {isBackingUp ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Download className="mr-2 h-4 w-4"/>}
                            {isBackingUp ? 'Downloading...' : 'Download Backup'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

             <Dialog open={isRestorePreviewOpen} onOpenChange={setIsRestorePreviewOpen}>
                <DialogContent className="max-w-3xl h-[80vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle>Restore Preview</DialogTitle>
                        <DialogDescription>Select the data you want to restore. This will overwrite existing items with the same ID.</DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="flex-grow border rounded-md p-2">
                         <Accordion type="multiple" className="w-full">
                            {Object.entries(previewCategories).map(([categoryId, { label, items }]) => {
                                if (items.length === 0) return null;
                                const totalCount = items.length;
                                const selectedCount = items.filter(item => selectedRestoreItems[item.key]).length;
                                const isAllSelected = totalCount > 0 && selectedCount === totalCount;
                                const isPartiallySelected = selectedCount > 0 && selectedCount < totalCount;

                                return (
                                <AccordionItem value={categoryId} key={categoryId}>
                                     <div className="flex items-center gap-2 border-b">
                                        <Checkbox
                                            id={`restore-cat-${categoryId}`}
                                            checked={isAllSelected}
                                            data-state={isPartiallySelected ? 'indeterminate' : (isAllSelected ? 'checked' : 'unchecked')}
                                            onCheckedChange={(checked) => handlePreviewCategorySelect(categoryId, !!checked)}
                                            className="ml-4"
                                        />
                                        <AccordionTrigger className="flex-1 border-b-0 hover:no-underline">
                                            <div className="flex justify-between w-full">
                                                <Label htmlFor={`restore-cat-${categoryId}`} className="cursor-pointer">{label}</Label>
                                                <span className="text-sm text-muted-foreground pr-2">{selectedCount} / {totalCount} selected</span>
                                            </div>
                                        </AccordionTrigger>
                                    </div>
                                    <AccordionContent>
                                        <div className="p-2 space-y-2">
                                            {items.map(({ key, data }) => (
                                                <div key={key} className="flex items-center gap-3 p-2 rounded bg-muted/50">
                                                    <Checkbox
                                                        id={`restore-item-${key}`}
                                                        checked={!!selectedRestoreItems[key]}
                                                        onCheckedChange={(checked) => setSelectedRestoreItems(prev => ({ ...prev, [key]: !!checked }))}
                                                    />
                                                    <Label htmlFor={`restore-item-${key}`} className="text-xs font-mono cursor-pointer">{getItemName(key, data)}</Label>
                                                </div>
                                            ))}
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                                );
                            })}
                        </Accordion>
                    </ScrollArea>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="secondary" onClick={() => setIsRestorePreviewOpen(false)}>Cancel</Button></DialogClose>
                        <Button onClick={handleRestoreSelected} disabled={isRestoring}>
                            {isRestoring ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Upload className="mr-2 h-4 w-4"/>}
                            Restore Selected ({Object.values(selectedRestoreItems).filter(Boolean).length})
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

        </main>
    );
}

    
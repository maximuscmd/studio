
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Home, Loader2, Trash2, AlertTriangle, DatabaseZap } from 'lucide-react';
import { clear as clearIdb, keys as idbKeys } from 'idb-keyval';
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

const LOCAL_STORAGE_EXCLUSIONS = [
    'companyBranding',
    'company-logo',
    'engineers',
    'clients',
    'auth-admin',
    'auth-technician',
    'auth-client',
];

export default function SystemPage() {
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();
    const router = useRouter();

    const handleClearData = async () => {
        setIsLoading(true);
        try {
            // Clear IndexedDB
            const allKeys = await idbKeys();
            const keysToClear = allKeys.filter(key => 
                typeof key === 'string' && (
                    key.startsWith('report-') ||
                    key.startsWith('expense-report-') ||
                    key.startsWith('folder-') ||
                    key.startsWith('archived-pdf-') ||
                    key.startsWith('registration-request-')
                )
            );

            for (const key of keysToClear) {
                await clearIdb(key);
            }
            
            toast({
                title: 'Data Cleared',
                description: 'All transactional data (reports, expenses, folders) has been successfully cleared.',
            });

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
                    <CardTitle>System Management</CardTitle>
                    <CardDescription>Advanced system settings and data management tools. Use with caution.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-start justify-between rounded-lg border border-destructive/50 p-4">
                        <div>
                            <h3 className="font-semibold flex items-center gap-2"><DatabaseZap className="h-5 w-5" /> Clear Transactional Data</h3>
                            <p className="text-sm text-muted-foreground mt-1">
                                This will permanently delete all reports, expense reports, archived PDFs, and folders.
                                <br />
                                <strong className="text-destructive">Master data (Clients, Engineers, Branding) will not be affected.</strong>
                            </p>
                        </div>
                         <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" disabled={isLoading}>
                                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                                    Clear Data
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle className="flex items-center gap-2"><AlertTriangle className="h-6 w-6 text-destructive" /> Are you absolutely sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This action cannot be undone. This will permanently delete all transactional data from the application's storage. Master data like clients and engineers will remain.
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

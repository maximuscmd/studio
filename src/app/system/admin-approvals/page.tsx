
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Loader2, Home, UserPlus, Check, X, Mail, Phone, Building, Briefcase } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, deleteDoc, addDoc, serverTimestamp, query } from 'firebase/firestore';
import { formatWhatsAppLink, safeFormatDate } from '@/lib/utils';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';

interface AdminRequest {
    id: string;
    adminEmail: string;
    adminName: string;
    adminPhone: string;
    companyName: string;
    companySector: string;
    createdAt: Date;
}

const RequestCard = ({ request }: { request: AdminRequest }) => {
    const { toast } = useToast();
    const [isProcessing, setIsProcessing] = useState(false);
    
    const handleApprove = async () => {
        setIsProcessing(true);
        try {
            // 1. Create a new organization/client entry
            const clientDocRef = await addDoc(collection(db, "clients"), {
                name: request.companyName,
                email: request.adminEmail,
                phone: request.adminPhone,
                address: `Office of ${request.companyName}`, // Default address
                code: request.companyName.toUpperCase().replace(/\s+/g, '').substring(0, 5),
                sector: request.companySector,
                contactPersons: [],
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            });
            const organizationId = clientDocRef.id;

            // 2. Create the new admin user
            const adminData = {
                username: `${request.adminName.toLowerCase().replace(/\s+/g, '.')}@${request.companyName.toLowerCase().replace(/\s+/g, '')}`,
                firstName: request.adminName,
                lastName: '',
                role: 'admin' as const,
                securityCode: 'solna1234',
                email: request.adminEmail,
                phone: request.adminPhone,
                organizationId: organizationId,
                companyName: request.companyName,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            };
            await addDoc(collection(db, "engineers"), adminData);

            // 3. Delete the request
            await deleteDoc(doc(db, "adminRequests", request.id));

            toast({
                title: 'Admin Approved',
                description: `Organization "${request.companyName}" and admin "${request.adminName}" have been created.`,
            });

        } catch (error: any) {
            toast({ title: 'Approval Failed', description: error.message || 'Could not process approval.', variant: 'destructive' });
        } finally {
            setIsProcessing(false);
        }
    };

    const handleReject = async () => {
        if (!confirm(`Are you sure you want to reject the request for ${request.companyName}?`)) return;
        setIsProcessing(true);
        try {
            await deleteDoc(doc(db, "adminRequests", request.id));
            toast({ title: 'Request Rejected', description: `The request for ${request.companyName} has been rejected.` });
        } catch (error: any) {
             toast({ title: 'Rejection Failed', description: error.message || 'Could not reject request.', variant: 'destructive' });
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <CardTitle>{request.companyName}</CardTitle>
                    <CardDescription>{safeFormatDate(request.createdAt, 'PPP')}</CardDescription>
                </div>
                <CardDescription>Request from: {request.adminName}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
                <p className="flex items-center gap-2"><Briefcase className="h-4 w-4 text-muted-foreground" /> {request.companySector}</p>
                <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" /> {request.adminEmail}</p>
                <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" /> {request.adminPhone}</p>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
                <Button variant="outline" size="icon" onClick={handleReject} disabled={isProcessing}>
                    <X className="h-4 w-4" />
                </Button>
                <Button onClick={handleApprove} disabled={isProcessing}>
                    {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    <span className="ml-2">Approve</span>
                </Button>
            </CardFooter>
        </Card>
    );
};

export default function AdminApprovalsPage() {
    const [requests, setRequests] = useState<AdminRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const { authenticatedTechnician, loading: authLoading } = useAuth();
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        if (!authLoading && authenticatedTechnician?.username !== 'admin') {
            router.push('/');
        }
    }, [authenticatedTechnician, authLoading, router]);

    useEffect(() => {
        if (authenticatedTechnician?.username !== 'admin') return;

        const q = query(collection(db, "adminRequests"));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const requestsData = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                createdAt: doc.data().createdAt.toDate(),
            } as AdminRequest));
            setRequests(requestsData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching admin requests:", error);
            toast({ title: "Error", description: "Failed to load admin requests.", variant: "destructive" });
            setLoading(false);
        });

        return () => unsubscribe();
    }, [authenticatedTechnician, toast]);

    if (loading || authLoading) {
        return (
          <main className="flex min-h-screen flex-col items-center justify-center p-24">
              <Loader2 className="h-16 w-16 animate-spin" />
          </main>
        );
    }
    
    if (authenticatedTechnician?.username !== 'admin') {
        return null;
    }


    return (
        <main className="flex-1 p-6 md:p-8">
            <div className="flex items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                    <Link href="/system" passHref>
                        <Button variant="outline" size="icon">
                            <Home className="h-4 w-4" />
                            <span className="sr-only">Home</span>
                        </Button>
                    </Link>
                    <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Admin Registration Approvals</h1>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>New Organization Requests</CardTitle>
                    <CardDescription>Review and approve new admins and their organizations.</CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                    ) : requests.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {requests.map(req => <RequestCard key={req.id} request={req} />)}
                        </div>
                    ) : (
                        <div className="text-center py-12 text-muted-foreground">
                            <UserPlus className="mx-auto h-12 w-12" />
                            <p className="mt-4">No pending admin requests.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}

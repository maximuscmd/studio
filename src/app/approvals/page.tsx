
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useRegistrationRequests, RegistrationRequest } from "@/contexts/registration-request-context";
import { useEngineers } from '@/contexts/engineer-context';
import { useClients } from '@/contexts/client-context';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Home, UserPlus, Check, X, Mail, Phone, Building, Briefcase, Send } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
} from "@/components/ui/alert-dialog";
import { formatWhatsAppLink } from '@/lib/utils';
import type { ContactPerson } from '@/lib/schema';
import { useAuth } from '@/contexts/auth-context';

type ApprovedUserDetails = {
    firstName: string;
    username: string;
    securityCode: string;
    phone: string;
    email: string;
};

type RejectedUserDetails = {
    firstName: string;
    username: string;
    phone: string;
    email: string;
};

const RequestCard = ({ request }: { request: RegistrationRequest }) => {
    const { approveRequest, rejectRequest } = useRegistrationRequests();
    const { engineers, addEngineer } = useEngineers();
    const { clients, updateClient } = useClients();
    const { toast } = useToast();
    const { authenticatedTechnician } = useAuth();
    
    const [isProcessing, setIsProcessing] = useState(false);
    const [approvedUser, setApprovedUser] = useState<ApprovedUserDetails | null>(null);
    const [rejectedUser, setRejectedUser] = useState<RejectedUserDetails | null>(null);
    const [isRejectConfirmOpen, setIsRejectConfirmOpen] = useState(false);
    
    const portalUrl = typeof window !== 'undefined' ? `${window.location.origin}/auth/technician` : '';
    const organizationId = authenticatedTechnician?.organizationId;

    const handleApprove = async () => {
        setIsProcessing(true);
        if (!organizationId) {
            toast({ title: 'Error', description: 'Could not determine organization.', variant: 'destructive'});
            setIsProcessing(false);
            return;
        }

        try {
            if (request.type === 'technician') {
                const existingEngineer = engineers.find(e => e.username.toLowerCase() === request.username.toLowerCase());
                if (existingEngineer) {
                    throw new Error(`Username "${request.username}" is already taken by another engineer.`);
                }
                
                const { type, ...engineerData } = request;
                const newEngineer = await addEngineer({
                    ...engineerData,
                    companyName: engineerData.companyName || '',
                    securityCode: 'solna1234', // Default password
                    role: 'engineer',
                    organizationId: organizationId,
                });
                setApprovedUser({
                    firstName: newEngineer.firstName,
                    username: newEngineer.username,
                    securityCode: newEngineer.securityCode,
                    phone: newEngineer.phone,
                    email: newEngineer.email,
                });
            } else if (request.type === 'client') {
                const client = clients.find(c => c.id === request.clientId);
                if (!client) throw new Error("Client not found");

                const newContact: ContactPerson = {
                    username: request.username,
                    firstName: request.firstName,
                    lastName: request.lastName,
                    email: request.email,
                    phone: request.phone,
                    occupation: request.occupation,
                    securityCode: 'solna1234', // Default password
                    organizationId: organizationId,
                };

                const updatedContactPersons = [...(client.contactPersons || []), newContact];
                await updateClient(client.id, { contactPersons: updatedContactPersons });
                
                setApprovedUser({
                    firstName: newContact.firstName!,
                    username: newContact.username!,
                    securityCode: newContact.securityCode!,
                    phone: newContact.phone!,
                    email: newContact.email!,
                });
            }
            await approveRequest(request.id);
        } catch (error: any) {
            toast({ title: 'Approval Failed', description: error.message || 'Could not process approval.', variant: 'destructive' });
            setApprovedUser(null);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleConfirmReject = () => {
        setIsRejectConfirmOpen(false);
        setRejectedUser({
            firstName: request.firstName,
            username: request.username,
            phone: request.phone,
            email: request.email,
        });
    };

    const processRejection = async () => {
        if (!rejectedUser) return;
        setIsProcessing(true);
        try {
            await rejectRequest(request.id);
            toast({ title: 'Request Rejected', description: `The registration request for ${request.username} has been rejected.` });
            setRejectedUser(null);
        } catch (error: any) {
             toast({ title: 'Rejection Failed', description: error.message || 'Could not reject request.', variant: 'destructive' });
        } finally {
            setIsProcessing(false);
        }
    };
    
    const credentialMessage = `Hello ${approvedUser?.firstName},\n\nYour registration has been approved. You can now log in with the following credentials:\n\nUsername: ${approvedUser?.username}\nSecurity Code: ${approvedUser?.securityCode}\n\nPlease change your security code upon first login.\n\nLogin here: ${portalUrl}`;
    const rejectionMessage = `Hello ${rejectedUser?.firstName},\n\nWe regret to inform you that your registration request has been rejected at this time. Please contact support if you have any questions.\n\nThank you for your understanding.`;


    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <CardTitle>{request.firstName} {request.lastName}</CardTitle>
                        <Badge variant={request.type === 'technician' ? 'secondary' : 'outline'} className="capitalize">{request.type}</Badge>
                    </div>
                    <CardDescription>@{request.username}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                    <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" /> {request.email}</p>
                    <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" /> {request.phone}</p>
                    {request.type === 'technician' && (
                        <>
                            {request.companyName && <p className="flex items-center gap-2"><Building className="h-4 w-4 text-muted-foreground" /> {request.companyName}</p>}
                            {request.specialization && <p className="flex items-center gap-2"><Briefcase className="h-4 w-4 text-muted-foreground" /> {request.specialization}</p>}
                        </>
                    )}
                    {request.type === 'client' && (
                        <>
                            <p className="flex items-center gap-2"><Building className="h-4 w-4 text-muted-foreground" /> {request.clientName}</p>
                            {request.occupation && <p className="flex items-center gap-2"><Briefcase className="h-4 w-4 text-muted-foreground" /> {request.occupation}</p>}
                        </>
                    )}
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                    <Button variant="outline" size="icon" onClick={() => setIsRejectConfirmOpen(true)} disabled={isProcessing}>
                        <X className="h-4 w-4" />
                    </Button>
                    <Button onClick={handleApprove} disabled={isProcessing}>
                        {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                        <span className="ml-2">Approve</span>
                    </Button>
                </CardFooter>
            </Card>

            {/* Approval Dialog */}
            {approvedUser && (
                 <AlertDialog open={!!approvedUser} onOpenChange={() => setApprovedUser(null)}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Account Approved!</AlertDialogTitle>
                            <AlertDialogDescription>
                                Account for {approvedUser.firstName} has been created. Send them their login credentials.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <div className="my-4 p-4 bg-muted rounded-md text-sm space-y-2">
                           <p><strong className="font-medium">Username:</strong> {approvedUser.username}</p>
                           <p><strong className="font-medium">Password:</strong> {approvedUser.securityCode}</p>
                        </div>
                        <AlertDialogFooter className="flex-col sm:flex-row gap-2">
                            <AlertDialogCancel onClick={() => setApprovedUser(null)}>Close</AlertDialogCancel>
                            {approvedUser.phone && (
                                <a href={formatWhatsAppLink(approvedUser.phone, credentialMessage)} target="_blank" rel="noopener noreferrer">
                                    <Button className="w-full"><Send className="mr-2 h-4 w-4" /> Send to WhatsApp</Button>
                                </a>
                            )}
                            <a href={`mailto:${approvedUser.email}?subject=Your%20Account%20is%20Ready&body=${encodeURIComponent(credentialMessage)}`}>
                                <Button className="w-full"><Mail className="mr-2 h-4 w-4" /> Send to Email</Button>
                            </a>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}

             {/* Reject Confirmation Dialog */}
             <AlertDialog open={isRejectConfirmOpen} onOpenChange={setIsRejectConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                           This will permanently reject the registration request for @{request.username}.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmReject}>Reject</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            
            {/* Rejection Notification Dialog */}
            {rejectedUser && (
                 <AlertDialog open={!!rejectedUser} onOpenChange={() => { setRejectedUser(null); processRejection(); }}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Notify User of Rejection</AlertDialogTitle>
                            <AlertDialogDescription>
                                The request for {rejectedUser.firstName} (@{rejectedUser.username}) has been marked for rejection. You can optionally send a notification.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                         <div className="my-4 p-4 bg-muted rounded-md text-sm">
                           <p className="italic">{rejectionMessage}</p>
                        </div>
                        <AlertDialogFooter className="flex-col sm:flex-row gap-2">
                            <AlertDialogCancel onClick={() => { setRejectedUser(null); processRejection(); }}>Skip & Reject</AlertDialogCancel>
                            {rejectedUser.phone && (
                                <a href={formatWhatsAppLink(rejectedUser.phone, rejectionMessage)} target="_blank" rel="noopener noreferrer">
                                    <Button className="w-full"><Send className="mr-2 h-4 w-4" /> Send to WhatsApp</Button>
                                </a>
                            )}
                            <a href={`mailto:${rejectedUser.email}?subject=Registration%20Request%20Update&body=${encodeURIComponent(rejectionMessage)}`}>
                                <Button className="w-full"><Mail className="mr-2 h-4 w-4" /> Send to Email</Button>
                            </a>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </>
    );
};


export default function RegistrationApprovalsPage() {
    const { requests, loading } = useRegistrationRequests();
    
    const technicianRequests = requests.filter(r => r.type === 'technician');
    const clientRequests = requests.filter(r => r.type === 'client');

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
                    <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Registration Approvals</h1>
                </div>
            </div>

            <Tabs defaultValue="technician">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                    <TabsTrigger value="technician">Technician Requests ({technicianRequests.length})</TabsTrigger>
                    <TabsTrigger value="client">Client Requests ({clientRequests.length})</TabsTrigger>
                </TabsList>
                <TabsContent value="technician">
                    <Card>
                        <CardHeader>
                            <CardTitle>Technician Registration Requests</CardTitle>
                            <CardDescription>Review and approve new technician accounts.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {loading ? (
                                <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                            ) : technicianRequests.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {technicianRequests.map(req => <RequestCard key={req.id} request={req} />)}
                                </div>
                            ) : (
                                <div className="text-center py-12 text-muted-foreground">
                                    <UserPlus className="mx-auto h-12 w-12" />
                                    <p className="mt-4">No pending technician requests.</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="client">
                     <Card>
                        <CardHeader>
                            <CardTitle>Client Contact Registration Requests</CardTitle>
                            <CardDescription>Review and approve new client contact accounts.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {loading ? (
                                <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                            ) : clientRequests.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {clientRequests.map(req => <RequestCard key={req.id} request={req} />)}
                                </div>
                            ) : (
                                <div className="text-center py-12 text-muted-foreground">
                                    <UserPlus className="mx-auto h-12 w-12" />
                                    <p className="mt-4">No pending client contact requests.</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </main>
    );
}

    

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useRegistrationRequests, RegistrationRequest } from "@/contexts/registration-request-context";
import { useEngineers } from '@/contexts/engineer-context';
import { useClients } from '@/contexts/client-context';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ArrowLeft, UserPlus, Check, X, Mail, Phone, Building, Briefcase } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const RequestCard = ({ request }: { request: RegistrationRequest }) => {
    const { approveRequest, rejectRequest } = useRegistrationRequests();
    const { addEngineer } = useEngineers();
    const { clients, updateClient } = useClients();
    const { toast } = useToast();
    const [isProcessing, setIsProcessing] = useState(false);

    const handleApprove = async () => {
        setIsProcessing(true);
        try {
            if (request.type === 'technician') {
                const { type, ...engineerData } = request;
                await addEngineer({
                    ...engineerData,
                    securityCode: 'solna1234', // Default password
                    role: 'engineer',
                });
            } else if (request.type === 'client') {
                const client = clients.find(c => c.id === request.clientId);
                if (!client) throw new Error("Client not found");

                const newContact = {
                    username: request.username,
                    firstName: request.firstName,
                    lastName: request.lastName,
                    email: request.email,
                    phone: request.phone,
                    occupation: request.occupation,
                    securityCode: 'solna1234', // Default password
                };

                const updatedContactPersons = [...(client.contactPersons || []), newContact];
                await updateClient(client.id, { contactPersons: updatedContactPersons });
            }
            await approveRequest(request.id);
            toast({ title: 'Request Approved', description: `User ${request.username} has been created.` });
        } catch (error: any) {
            toast({ title: 'Approval Failed', description: error.message || 'Could not process approval.', variant: 'destructive' });
        } finally {
            setIsProcessing(false);
        }
    };

    const handleReject = async () => {
        if (confirm(`Are you sure you want to reject the registration for ${request.username}?`)) {
            setIsProcessing(true);
            try {
                await rejectRequest(request.id);
                toast({ title: 'Request Rejected', description: `The registration request for ${request.username} has been rejected.` });
            } catch (error: any) {
                 toast({ title: 'Rejection Failed', description: error.message || 'Could not reject request.', variant: 'destructive' });
            } finally {
                setIsProcessing(false);
            }
        }
    };

    return (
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
                        <p className="flex items-center gap-2"><Building className="h-4 w-4 text-muted-foreground" /> {request.companyName}</p>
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
                            <ArrowLeft className="h-4 w-4" />
                            <span className="sr-only">Back to Dashboard</span>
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


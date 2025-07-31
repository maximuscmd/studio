
'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { technicianRegistrationRequestSchema, clientRegistrationRequestSchema } from '@/lib/schema';
import { Loader2, ArrowLeft, Check, ChevronsUpDown, Home } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useClients } from '@/contexts/client-context';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { useRegistrationRequests } from '@/contexts/registration-request-context';
import { useBranding } from '@/contexts/branding-context';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';

type TechnicianRequestValues = z.infer<typeof technicianRegistrationRequestSchema>;
type ClientRequestValues = z.infer<typeof clientRegistrationRequestSchema>;

function TechnicianForm() {
    const { toast } = useToast();
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { addRequest } = useRegistrationRequests();
    const { branding, organizationId: brandingOrgId } = useBranding();
    
    const form = useForm<TechnicianRequestValues>({
        resolver: zodResolver(technicianRegistrationRequestSchema),
        defaultValues: { 
            firstName: '', 
            lastName: '', 
            username: '', 
            email: '', 
            phone: '', 
            specialization: '',
            companyName: '',
        },
    });
    
    useEffect(() => {
        form.setValue('companyName', branding.text || 'SOLNA');
    }, [branding.text, form]);

    const onSubmit = async (data: TechnicianRequestValues) => {
        if (!brandingOrgId) {
            toast({ title: 'Error', description: 'Cannot determine the target organization. Please contact support.', variant: 'destructive' });
            return;
        }
        setIsSubmitting(true);
        try {
            const fullUsername = `${data.username}@${branding.text || 'solna'}`;
            await addRequest({ ...data, username: fullUsername, type: 'technician', organizationId: brandingOrgId });
            toast({
                title: 'Request Submitted',
                description: 'Your registration request is pending administrator approval.',
            });
            router.push('/auth/technician');
        } catch (error) {
             toast({
                title: 'Submission Failed',
                description: 'There was an error submitting your request. Please try again.',
                variant: 'destructive',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const onInvalid = () => {
        toast({
            title: "Submission failed",
            description: "Please check the form for errors and try again.",
            variant: "destructive"
        })
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="firstName" render={({ field }) => (<FormItem><FormLabel>First Name</FormLabel><FormControl><Input placeholder="John" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="lastName" render={({ field }) => (<FormItem><FormLabel>Last Name</FormLabel><FormControl><Input placeholder="Doe" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField
                        control={form.control}
                        name="username"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Username</FormLabel>
                                <div className="relative">
                                    <FormControl>
                                        <Input
                                            {...field}
                                            type="text"
                                            placeholder="arifin"
                                            className="pr-24"
                                        />
                                    </FormControl>
                                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-muted-foreground">
                                        @{branding.text || 'solna'}
                                    </div>
                                </div>
                                <FormMessage />
                            </FormItem>
                        )}
                        />
                    <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="john.doe@example.com" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="phone" render={({ field }) => (<FormItem><FormLabel>Phone</FormLabel><FormControl><Input placeholder="+123456789" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="specialization" render={({ field }) => (<FormItem><FormLabel>Specialization (Optional)</FormLabel><FormControl><Input placeholder="e.g., Teknisi Listrik, Teknisi Mekanik, Operator" {...field} /></FormControl><FormMessage /></FormItem>)} />
                </div>
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Send Request
                </Button>
            </form>
        </Form>
    );
}

function ClientContactForm() {
    const { toast } = useToast();
    const router = useRouter();
    const { clients, loading: clientsLoading } = useClients();
    const { addRequest } = useRegistrationRequests();
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const form = useForm<ClientRequestValues>({
        resolver: zodResolver(clientRegistrationRequestSchema),
        defaultValues: { clientId: '', firstName: '', lastName: '', username: '', email: '', phone: '', occupation: '' },
    });

    const selectedClientId = form.watch('clientId');
    const selectedClient = clients.find(c => c.id === selectedClientId);
    
    const onSubmit = async (data: ClientRequestValues) => {
        setIsSubmitting(true);
        if (!selectedClient) {
            toast({ title: "Error", description: "Selected company not found.", variant: "destructive"});
            setIsSubmitting(false);
            return;
        }

        try {
            const fullUsername = `${data.username}@${selectedClient.code || selectedClient.name.toLowerCase()}`;
            await addRequest({ ...data, username: fullUsername, type: 'client', clientName: selectedClient.name, organizationId: selectedClient.organizationId });
            toast({
                title: 'Request Submitted',
                description: 'Your registration request is pending administrator approval.',
            });
            router.push('/auth/technician');
        } catch (error) {
             toast({
                title: 'Submission Failed',
                description: 'There was an error submitting your request. Please try again.',
                variant: 'destructive',
            });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const onInvalid = () => {
        toast({
            title: "Submission failed",
            description: "Please check the form for errors and try again.",
            variant: "destructive"
        })
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-4">
                 <FormField
                    control={form.control}
                    name="clientId"
                    render={({ field }) => (
                    <FormItem className="flex flex-col">
                        <FormLabel>Your Company</FormLabel>
                        <Popover open={open} onOpenChange={setOpen}>
                        <PopoverTrigger asChild>
                            <FormControl>
                            <Button
                                variant="outline"
                                role="combobox"
                                disabled={clientsLoading}
                                className={cn('w-full justify-between', !field.value && 'text-muted-foreground')}
                            >
                                {field.value ? clients.find((c) => c.id === field.value)?.name : 'Select your company'}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                            </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                            <Command>
                            <CommandInput placeholder="Search company..." />
                            <CommandList>
                                <CommandEmpty>No company found.</CommandEmpty>
                                <CommandGroup>
                                {clients.map((client) => (
                                    <CommandItem
                                    value={client.name}
                                    key={client.id}
                                    onSelect={() => {
                                        form.setValue('clientId', client.id);
                                        setOpen(false);
                                    }}
                                    >
                                    <Check className={cn('mr-2 h-4 w-4', client.id === field.value ? 'opacity-100' : 'opacity-0')} />
                                    {client.name}
                                    </CommandItem>
                                ))}
                                </CommandGroup>
                            </CommandList>
                            </Command>
                        </PopoverContent>
                        </Popover>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="firstName" render={({ field }) => (<FormItem><FormLabel>First Name</FormLabel><FormControl><Input placeholder="Jane" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="lastName" render={({ field }) => (<FormItem><FormLabel>Last Name</FormLabel><FormControl><Input placeholder="Doe" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    
                    <FormField
                        control={form.control}
                        name="username"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Username</FormLabel>
                                <div className="relative">
                                    <FormControl>
                                        <Input
                                            {...field}
                                            type="text"
                                            placeholder="janedoe"
                                            className="pr-24"
                                            disabled={!selectedClient}
                                        />
                                    </FormControl>
                                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-muted-foreground">
                                        @{selectedClient?.code || selectedClient?.name.toLowerCase() || '...'}
                                    </div>
                                </div>
                                {!selectedClient && <FormDescription className="text-xs text-destructive">Select a company first.</FormDescription>}
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    
                    <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="jane.doe@example.com" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="phone" render={({ field }) => (<FormItem><FormLabel>Phone</FormLabel><FormControl><Input placeholder="+123456789" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="occupation" render={({ field }) => (<FormItem><FormLabel>Position / Occupation</FormLabel><FormControl><Input placeholder="e.g., Project Manager" {...field} /></FormControl><FormMessage /></FormItem>)} />
                </div>
                 <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Send Request
                </Button>
            </form>
        </Form>
    );
}


export default function RequestRegisterPage() {
    const { isAdmin } = useAuth();
    return (
        <main className="flex min-h-screen flex-col items-center justify-center p-4">
            {isAdmin && (
               <div className="absolute top-4 right-4">
                  <Button asChild variant="outline" size="icon">
                    <Link href="/">
                        <Home className="h-4 w-4" />
                        <span className="sr-only">Home</span>
                    </Link>
                  </Button>
               </div>
            )}
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle className="text-2xl font-bold text-primary">Request Registration</CardTitle>
                    <CardDescription>
                        Submit your information to request an account. Your request will be sent to an administrator for approval.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue="technician">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="technician">I am a Technician</TabsTrigger>
                            <TabsTrigger value="client">I am a Client Contact</TabsTrigger>
                        </TabsList>
                        <TabsContent value="technician" className="pt-6">
                            <TechnicianForm />
                        </TabsContent>
                        <TabsContent value="client" className="pt-6">
                            <ClientContactForm />
                        </TabsContent>
                    </Tabs>
                </CardContent>
                <CardFooter className="flex justify-center p-4 border-t">
                    <Button variant="link" asChild>
                        <Link href="/auth/technician">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Login
                        </Link>
                    </Button>
                </CardFooter>
            </Card>
        </main>
    );
}

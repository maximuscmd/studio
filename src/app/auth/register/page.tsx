
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { engineerFormSchema, clientContactRegistrationSchema } from '@/lib/schema';
import { Loader2, Eye, EyeOff, Check, ChevronsUpDown } from 'lucide-react';
import { useEngineers } from '@/contexts/engineer-context';
import { useAuth } from '@/contexts/auth-context';
import { useClients } from '@/contexts/client-context';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';


type EngineerFormValues = z.infer<typeof engineerFormSchema>;
type ClientContactFormValues = z.infer<typeof clientContactRegistrationSchema>;

function TechnicianRegisterForm() {
    const { toast } = useToast();
    const { addEngineer, loading: engineersLoading } = useEngineers();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const form = useForm<EngineerFormValues>({
        resolver: zodResolver(engineerFormSchema),
        defaultValues: {
          username: '', firstName: '', lastName: '', companyName: '', code: '',
          email: '', phone: '', address: '', specialization: '',
          securityCode: '', role: 'engineer',
        },
      });

    const onSubmit = async (data: EngineerFormValues) => {
        setIsSubmitting(true);
        try {
            await addEngineer(data);
            toast({
                title: 'Registration Successful',
                description: `Technician ${data.username} has been successfully created.`,
            });
            form.reset();
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'An unexpected error occurred.',
                variant: 'destructive',
            });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                    <FormField control={form.control} name="username" render={({ field }) => (<FormItem><FormLabel>Username</FormLabel><FormControl><Input placeholder="e.g. johndoe" {...field} /></FormControl><FormDescription>This will be used for login.</FormDescription><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="firstName" render={({ field }) => (<FormItem><FormLabel>First Name</FormLabel><FormControl><Input placeholder="e.g. John" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="lastName" render={({ field }) => (<FormItem><FormLabel>Last Name</FormLabel><FormControl><Input placeholder="e.g. Doe" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="companyName" render={({ field }) => (<FormItem><FormLabel>Company</FormLabel><FormControl><Input placeholder="e.g. PT. Sentral Service" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="specialization" render={({ field }) => (<FormItem><FormLabel>Specialization</FormLabel><FormControl><Input placeholder="e.g. Electrical Engineer" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="john.doe@example.com" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="phone" render={({ field }) => (<FormItem><FormLabel>Phone</FormLabel><FormControl><Input placeholder="+1 234 567 890" {...field} /></FormControl><FormDescription>This number can be used for WhatsApp.</FormDescription><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="address" render={({ field }) => (<FormItem className="md:col-span-2"><FormLabel>Address</FormLabel><FormControl><Textarea placeholder="123 Main St, Anytown, USA" className="resize-none" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="securityCode" render={({ field }) => (<FormItem><FormLabel>Security Code (PIN)</FormLabel><FormControl><div className="relative"><Input type={showPassword ? 'text' : 'password'} placeholder="****" {...field} /><Button type="button" variant="ghost" size="icon" className="absolute inset-y-0 right-0 h-full px-3 text-muted-foreground" onClick={() => setShowPassword((prev) => !prev)}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}<span className="sr-only">{showPassword ? 'Hide password' : 'Show password'}</span></Button></div></FormControl><FormDescription>A 4-digit PIN for technician login.</FormDescription><FormMessage /></FormItem>)} />
                </div>
                <CardFooter className="flex justify-end p-0 pt-6">
                    <Button type="submit" disabled={isSubmitting || engineersLoading}>
                        {(isSubmitting || engineersLoading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {isSubmitting ? 'Registering...' : 'Register Technician'}
                    </Button>
                </CardFooter>
            </form>
        </Form>
    );
}


function ClientContactRegisterForm() {
    const { toast } = useToast();
    const { clients, updateClient, loading: clientsLoading } = useClients();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [openPopover, setOpenPopover] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const form = useForm<ClientContactFormValues>({
        resolver: zodResolver(clientContactRegistrationSchema),
        defaultValues: {
            clientId: '', firstName: '', lastName: '', username: '', email: '',
            phone: '', occupation: '', securityCode: 'solna1234',
        },
    });

    const selectedClientId = form.watch('clientId');
    const selectedClient = clients.find(c => c.id === selectedClientId);

    const onSubmit = async (data: ClientContactFormValues) => {
        setIsSubmitting(true);
        try {
            if (!selectedClient) throw new Error("Client not found");

            const fullUsername = `${data.username}@${selectedClient.code || selectedClient.name.toLowerCase()}`;

            const newContact = {
                username: fullUsername,
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                phone: data.phone,
                occupation: data.occupation,
                securityCode: data.securityCode,
            };

            const updatedContactPersons = [...(selectedClient.contactPersons || []), newContact];
            await updateClient(selectedClient.id, { contactPersons: updatedContactPersons });

            toast({
                title: 'Registration Successful',
                description: `Client contact ${data.username} has been created for ${selectedClient.name}.`,
            });
            form.reset();

        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'An unexpected error occurred.',
                variant: 'destructive',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                 <FormField control={form.control} name="clientId" render={({ field }) => (<FormItem className="flex flex-col"><FormLabel>Company</FormLabel><Popover open={openPopover} onOpenChange={setOpenPopover}><PopoverTrigger asChild><FormControl><Button variant="outline" role="combobox" disabled={clientsLoading} className={cn('w-full justify-between', !field.value && 'text-muted-foreground')}>{field.value ? clients.find((c) => c.id === field.value)?.name : 'Select Company'}<ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" /></Button></FormControl></PopoverTrigger><PopoverContent className="w-[--radix-popover-trigger-width] p-0"><Command><CommandInput placeholder="Search company..." /><CommandList><CommandEmpty>No company found.</CommandEmpty><CommandGroup>{clients.map((client) => (<CommandItem value={client.name} key={client.id} onSelect={() => { form.setValue('clientId', client.id); setOpenPopover(false);}}><Check className={cn('mr-2 h-4 w-4', client.id === field.value ? 'opacity-100' : 'opacity-0')} />{client.name}</CommandItem>))}</CommandGroup></CommandList></Command></PopoverContent></Popover><FormMessage /></FormItem>)} />
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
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
                                            placeholder="e.g. janedoe"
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
                    <FormField control={form.control} name="firstName" render={({ field }) => (<FormItem><FormLabel>First Name</FormLabel><FormControl><Input placeholder="e.g. Jane" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="lastName" render={({ field }) => (<FormItem><FormLabel>Last Name</FormLabel><FormControl><Input placeholder="e.g. Doe" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="occupation" render={({ field }) => (<FormItem><FormLabel>Position / Occupation</FormLabel><FormControl><Input placeholder="e.g., Project Manager" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="jane.doe@example.com" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="phone" render={({ field }) => (<FormItem><FormLabel>Phone</FormLabel><FormControl><Input placeholder="+123456789" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="securityCode" render={({ field }) => (<FormItem><FormLabel>Security Code (PIN)</FormLabel><FormControl><div className="relative"><Input type={showPassword ? 'text' : 'password'} placeholder="****" {...field} /><Button type="button" variant="ghost" size="icon" className="absolute inset-y-0 right-0 h-full px-3 text-muted-foreground" onClick={() => setShowPassword((prev) => !prev)}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}<span className="sr-only">{showPassword ? 'Hide password' : 'Show password'}</span></Button></div></FormControl><FormDescription>Default is 'solna1234'.</FormDescription><FormMessage /></FormItem>)} />
                 </div>
                 <CardFooter className="flex justify-end p-0 pt-6">
                    <Button type="submit" disabled={isSubmitting || clientsLoading}>
                        {(isSubmitting || clientsLoading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {isSubmitting ? 'Registering...' : 'Register Contact'}
                    </Button>
                </CardFooter>
            </form>
        </Form>
    );
}

export default function RegisterPage() {
  const router = useRouter();
  const { isAdmin, loading: authLoading } = useAuth();
  
  useEffect(() => {
    if (!authLoading && !isAdmin) {
      router.push('/');
    }
  }, [isAdmin, authLoading, router]);

  if (authLoading || !isAdmin) {
      return (
        <main className="flex min-h-screen flex-col items-center justify-center p-24">
            <p>Redirecting...</p>
            <Loader2 className="h-16 w-16 animate-spin mt-4" />
        </main>
      );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-6 md:p-8">
       <div className="absolute top-4 right-4">
          <Button asChild variant="outline">
            <Link href="/">
                Dashboard
            </Link>
          </Button>
       </div>
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">User Registration</CardTitle>
          <CardDescription>Create a new user account. All fields are optional except where indicated.</CardDescription>
        </CardHeader>
        <CardContent>
            <Tabs defaultValue="technician">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="technician">Register Technician</TabsTrigger>
                    <TabsTrigger value="client">Register Client Contact</TabsTrigger>
                </TabsList>
                <TabsContent value="technician" className="pt-6">
                    <TechnicianRegisterForm />
                </TabsContent>
                <TabsContent value="client" className="pt-6">
                    <ClientContactRegisterForm />
                </TabsContent>
            </Tabs>
        </CardContent>
         <CardFooter className="flex justify-center p-4 border-t">
              <p className="text-sm text-muted-foreground">
                  Need to log in?{' '}
                  <Link href="/auth/technician" className="underline hover:text-primary">
                      Login here
                  </Link>
              </p>
          </CardFooter>
      </Card>
    </main>
  );
}

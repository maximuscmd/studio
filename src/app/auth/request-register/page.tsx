
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ArrowLeft, Check, ChevronsUpDown } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { technicianRegistrationRequestSchema, clientRegistrationRequestSchema } from '@/lib/schema';
import { useClients } from '@/contexts/client-context';

type TechnicianFormValues = z.infer<typeof technicianRegistrationRequestSchema>;
type ClientFormValues = z.infer<typeof clientRegistrationRequestSchema>;

const TechnicianRequestForm = () => {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const form = useForm<TechnicianFormValues>({
    resolver: zodResolver(technicianRegistrationRequestSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      username: '',
      email: '',
      phone: '',
      companyName: '',
      specialization: '',
    },
  });

  const onSubmit = async (data: TechnicianFormValues) => {
    setIsSubmitting(true);
    // Simulate API call to send request
    await new Promise(resolve => setTimeout(resolve, 1500));
    toast({
      title: 'Request Sent',
      description: `Your registration request as ${data.firstName} has been sent for approval.`,
    });
    form.reset();
    setIsSubmitting(false);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>First Name</FormLabel>
                <FormControl><Input placeholder="John" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lastName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Last Name</FormLabel>
                <FormControl><Input placeholder="Doe" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Desired Username</FormLabel>
                <FormControl><Input placeholder="johndoe" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl><Input type="email" placeholder="john.doe@example.com" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone Number</FormLabel>
                <FormControl><Input placeholder="+123456789" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="companyName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Company Name</FormLabel>
                <FormControl><Input placeholder="Acme Services" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
           <FormField
            control={form.control}
            name="specialization"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Specialization</FormLabel>
                <FormControl><Input placeholder="e.g., HVAC Technician" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Send Registration Request
        </Button>
      </form>
    </Form>
  );
};

const ClientRequestForm = () => {
  const { clients, loading: clientsLoading } = useClients();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [open, setOpen] = useState(false);

  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientRegistrationRequestSchema),
    defaultValues: {
      clientId: '',
      firstName: '',
      lastName: '',
      username: '',
      email: '',
      phone: '',
      occupation: '',
    },
  });

  const onSubmit = async (data: ClientFormValues) => {
    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    toast({
      title: 'Request Sent',
      description: `Your request to join as a contact for ${clients.find(c=>c.id === data.clientId)?.name} has been sent.`,
    });
    form.reset();
    setIsSubmitting(false);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="clientId"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Your Company</FormLabel>
              <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button variant="outline" role="combobox" disabled={clientsLoading} className={cn('w-full justify-between', !field.value && 'text-muted-foreground')}>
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
                          <CommandItem value={client.name} key={client.id} onSelect={() => { form.setValue('clientId', client.id); setOpen(false); }}>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField control={form.control} name="firstName" render={({ field }) => (<FormItem><FormLabel>First Name</FormLabel><FormControl><Input placeholder="Jane" {...field} /></FormControl><FormMessage /></FormItem>)} />
          <FormField control={form.control} name="lastName" render={({ field }) => (<FormItem><FormLabel>Last Name</FormLabel><FormControl><Input placeholder="Smith" {...field} /></FormControl><FormMessage /></FormItem>)} />
          <FormField control={form.control} name="username" render={({ field }) => (<FormItem><FormLabel>Desired Username</FormLabel><FormControl><Input placeholder="janesmith" {...field} /></FormControl><FormMessage /></FormItem>)} />
          <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="jane.smith@example.com" {...field} /></FormControl><FormMessage /></FormItem>)} />
          <FormField control={form.control} name="phone" render={({ field }) => (<FormItem><FormLabel>Phone Number</FormLabel><FormControl><Input placeholder="+123456789" {...field} /></FormControl><FormMessage /></FormItem>)} />
          <FormField control={form.control} name="occupation" render={({ field }) => (<FormItem><FormLabel>Position/Occupation</FormLabel><FormControl><Input placeholder="e.g., Project Manager" {...field} /></FormControl><FormMessage /></FormItem>)} />
        </div>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Send Registration Request
        </Button>
      </form>
    </Form>
  );
};


export default function RequestRegisterPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Request an Account</CardTitle>
          <CardDescription>Select your role and fill out the form. Your request will be sent to an administrator for approval.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="technician">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="technician">I am a Technician</TabsTrigger>
              <TabsTrigger value="client">I am a Client</TabsTrigger>
            </TabsList>
            <TabsContent value="technician" className="pt-4">
              <TechnicianRequestForm />
            </TabsContent>
            <TabsContent value="client" className="pt-4">
              <ClientRequestForm />
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter className="flex justify-center p-4">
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

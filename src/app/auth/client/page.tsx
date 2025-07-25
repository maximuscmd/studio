
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from '@/components/ui/form';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { useClients } from '@/contexts/client-context';
import { useAuth } from '@/contexts/auth-context';
import { Check, ChevronsUpDown, Loader2, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import type { ContactPerson } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';

const loginSchema = z.object({
  clientId: z.string().min(1, 'Please select your company.'),
  contactPersonName: z.string().min(1, 'Please select your name.'),
  contactId: z.string().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function ClientLoginPage() {
  const router = useRouter();
  const { clients, loading: clientsLoading, updateClient } = useClients();
  const { loginClient, authenticatedClient } = useAuth();
  const { toast } = useToast();

  const [clientPopoverOpen, setClientPopoverOpen] = useState(false);
  const [contactPopoverOpen, setContactPopoverOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [firstTimeLoginId, setFirstTimeLoginId] = useState<string | null>(null);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      clientId: '',
      contactPersonName: '',
      contactId: '',
    },
  });

  const selectedClientId = form.watch('clientId');
  const selectedClient = clients.find(c => c.id === selectedClientId);
  const availableContacts = selectedClient?.contactPersons || [];

  const handleContactSelect = async (contact: ContactPerson) => {
    form.setValue('contactPersonName', `${contact.firstName} ${contact.lastName || ''}`.trim());
    setContactPopoverOpen(false);
    
    if (!contact.id) {
        const newId = uuidv4();
        setFirstTimeLoginId(newId);
        form.setValue('contactId', newId, { shouldValidate: true });
        toast({
            title: "First-Time Login",
            description: "We've generated a secure password for you. Please use it for future logins.",
        });
    } else {
        setFirstTimeLoginId(null);
    }
  }

  const onSubmit = async (data: LoginFormValues) => {
    setIsSubmitting(true);
    
    const contactPerson = availableContacts.find(cp => `${cp.firstName} ${cp.lastName || ''}`.trim() === data.contactPersonName);

    if (!contactPerson) {
        toast({ title: 'Error', description: 'Selected contact person not found.', variant: 'destructive' });
        setIsSubmitting(false);
        return;
    }
    
    // Use the entered password, or the newly generated one for first-time login
    const password = data.contactId || contactPerson.id;
    if (!password) {
        toast({ title: 'Error', description: 'Password is required.', variant: 'destructive' });
        setIsSubmitting(false);
        return;
    }

    const success = await loginClient(data.clientId, data.contactPersonName, password);

    if (success) {
      router.push('/');
    }
    setIsSubmitting(false);
  };
  
   useEffect(() => {
    if (authenticatedClient) {
      router.push('/');
    }
  }, [authenticatedClient, router]);

  if (clientsLoading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-24">
        <Skeleton className="h-96 w-full max-w-md" />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Client Login</CardTitle>
          <CardDescription>Select your company and name to log in.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Company Name</FormLabel>
                    <Popover open={clientPopoverOpen} onOpenChange={setClientPopoverOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button variant="outline" role="combobox" className={cn('w-full justify-between', !field.value && 'text-muted-foreground')}>
                            {field.value ? clients.find((c) => c.id === field.value)?.name : 'Select company'}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                        <Command>
                          <CommandInput placeholder="Search company..." />
                          <CommandList><CommandEmpty>No company found.</CommandEmpty><CommandGroup>
                              {clients.map((client) => (
                                <CommandItem value={client.name} key={client.id} onSelect={() => {
                                    form.setValue('clientId', client.id);
                                    form.setValue('contactPersonName', ''); // Reset contact person on client change
                                    setClientPopoverOpen(false);
                                }}>
                                  <Check className={cn('mr-2 h-4 w-4', client.id === field.value ? 'opacity-100' : 'opacity-0')} />
                                  {client.name}
                                </CommandItem>
                              ))}
                          </CommandGroup></CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="contactPersonName"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Your Name</FormLabel>
                    <Popover open={contactPopoverOpen} onOpenChange={setContactPopoverOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button variant="outline" role="combobox" disabled={!selectedClientId} className={cn('w-full justify-between', !field.value && 'text-muted-foreground')}>
                            {field.value || "Select your name"}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                        <Command>
                          <CommandInput placeholder="Search your name..." />
                          <CommandList><CommandEmpty>No contact person found.</CommandEmpty><CommandGroup>
                            {availableContacts.map((contact, index) => (
                              <CommandItem value={`${contact.firstName} ${contact.lastName || ''}`} key={index} onSelect={() => handleContactSelect(contact)}>
                                <Check className={cn('mr-2 h-4 w-4', field.value === `${contact.firstName} ${contact.lastName || ''}`.trim() ? 'opacity-100' : 'opacity-0')} />
                                {`${contact.firstName} ${contact.lastName || ''}`.trim()}
                              </CommandItem>
                            ))}
                          </CommandGroup></CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="contactId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password (Contact ID)</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input type={showPassword ? 'text' : 'password'} placeholder="Enter your Contact ID" {...field} />
                        <Button type="button" variant="ghost" size="icon" className="absolute inset-y-0 right-0 h-full px-3 text-muted-foreground" onClick={() => setShowPassword((prev) => !prev)}>
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          <span className="sr-only">{showPassword ? 'Hide password' : 'Show password'}</span>
                        </Button>
                      </div>
                    </FormControl>
                     {firstTimeLoginId && (
                        <FormDescription>
                            This is your new password for future logins. Please save it.
                        </FormDescription>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSubmitting ? 'Logging in...' : 'Login'}
              </Button>
            </form>
          </Form>
        </CardContent>
         <CardFooter className="flex flex-col gap-4 p-4">
             <p className="text-sm text-muted-foreground">
                Are you a technician or admin?{' '}
                <Link href="/auth/technician" className="underline hover:text-primary">
                    Login here
                </Link>
            </p>
        </CardFooter>
      </Card>
    </main>
  );
}

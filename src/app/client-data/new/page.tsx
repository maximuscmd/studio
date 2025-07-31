
'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { clientFormSchema, type ContactPerson } from '@/lib/schema';
import { ArrowLeft, Home, PlusCircle, Trash2, Loader2, Eye, EyeOff } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { useState } from 'react';
import { useClients } from '@/contexts/client-context';

type ClientFormValues = z.infer<typeof clientFormSchema>;

const defaultContactPerson = { username: '', firstName: '', lastName: '', email: '', phone: '', address: '', occupation: '', securityCode: 'solna1234' };

export default function NewClientPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { addClient } = useClients();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState<Record<number, boolean>>({});

  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: {
      name: '',
      code: '',
      email: '',
      phone: '',
      address: '',
      sector: '',
      contactPersons: [defaultContactPerson],
    },
  });
  
  const { control, watch } = form;

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "contactPersons",
  });
  
  const filterEmptyContactPersons = (contactPersons?: Partial<ContactPerson>[]) => {
    if (!contactPersons) return [];
    // Only keep contacts if they have a username, which is the primary identifier for login.
    return contactPersons.filter(p => p && typeof p.username === 'string' && p.username.trim() !== '');
  };

  const clientCode = watch('code');
  const clientName = watch('name');

  const onSubmit = async (data: ClientFormValues) => {
    setIsSubmitting(true);
    try {
      const filteredContacts = filterEmptyContactPersons(data.contactPersons);
      
      const newClientData = {
        name: data.name,
        code: data.code || '',
        email: data.email || '',
        phone: data.phone || '',
        address: data.address || '',
        sector: data.sector || '',
        contactPersons: filteredContacts.map(cp => ({
            username: cp.username ? `${cp.username}@${data.code || data.name.toLowerCase()}` : '',
            securityCode: cp.securityCode || 'solna1234',
            firstName: cp.firstName || '',
            lastName: cp.lastName || '',
            email: cp.email || '',
            phone: cp.phone || '',
            address: cp.address || '',
            occupation: cp.occupation || '',
            domicile: cp.domicile || '',
            placeOfBirth: cp.placeOfBirth || '',
            dateOfBirth: cp.dateOfBirth || null,
            ktpPhoto: cp.ktpPhoto || '',
            profilePhoto: cp.profilePhoto || '',
        })),
      };
      
      await addClient(newClientData);
      
      toast({
        title: 'Client Added',
        description: `${data.name} has been successfully added.`,
        action: (
           <Button variant="outline" size="sm" asChild>
              <Link href="/client-data"><Eye className="mr-2 h-4 w-4" />View List</Link>
           </Button>
        ),
      });
      form.reset();
      router.push('/client-data');
    } catch (error) {
       toast({
        title: 'Error Adding Client',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
      console.error("Error adding document: ", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/" passHref>
          <Button variant="outline" size="icon">
            <Home className="h-4 w-4" />
            <span className="sr-only">Home</span>
          </Button>
        </Link>
        <Button variant="outline" size="icon" asChild>
          <Link href="/client-data">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Link>
        </Button>
        <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">New Client</h1>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card>
            <CardHeader>
              <CardTitle>Client</CardTitle>
              <CardDescription>Fill in the details below to add a new client.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4 rounded-md border p-4">
                <h3 className="text-lg font-medium">Profile Company</h3>
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Acme Inc." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Code (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. ACME-001" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="sector"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Sector (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. General Contractor, IT Services" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="john.doe@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="+1 234 567 890" {...field} />
                      </FormControl>
                      <FormDescription>
                        This number can be used for WhatsApp.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="123 Main St, Anytown, USA"
                          className="resize-none"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
               <div className="space-y-4 rounded-md border p-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium">Contact Person</h3>
                   <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => append(defaultContactPerson)}
                    >
                      <PlusCircle className="mr-2 h-4 w-4" />
                      Add Contact Person
                    </Button>
                </div>
                {fields.map((field, index) => (
                  <div key={field.id} className="space-y-4 rounded-md border p-4 relative">
                     <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                        onClick={() => remove(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    <FormField
                      control={form.control}
                      name={`contactPersons.${index}.username`}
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
                                  />
                              </FormControl>
                              <div className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-muted-foreground">
                                  @{clientCode || clientName?.toLowerCase() || '...'}
                              </div>
                          </div>
                          <FormDescription>Username for client portal login.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`contactPersons.${index}.securityCode`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Security Code (PIN)</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input type={showPassword[index] ? 'text' : 'password'} placeholder="****" {...field} />
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="absolute inset-y-0 right-0 h-full px-3 text-muted-foreground"
                                onClick={() => setShowPassword(prev => ({...prev, [index]: !prev[index]}))}
                              >
                                {showPassword[index] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </Button>
                            </div>
                          </FormControl>
                          <FormDescription>The PIN used for portal login. Defaults to 'solna1234'.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`contactPersons.${index}.firstName`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>First Name</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Jane" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name={`contactPersons.${index}.lastName`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Last Name (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Doe" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`contactPersons.${index}.occupation`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Occupation/Position (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Project Manager" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`contactPersons.${index}.email`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="jane.doe@example.com" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`contactPersons.${index}.phone`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="+1 987 654 321" {...field} />
                          </FormControl>
                           <FormDescription>
                            This number can be used for WhatsApp.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`contactPersons.${index}.address`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Address (Optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="456 Oak Ave, Anytown, USA"
                              className="resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {index < fields.length - 1 && <Separator className="my-4"/>}
                  </div>
                ))}
              </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
              <Button type="button" variant="secondary" asChild>
                <Link href="/client-data">Cancel</Link>
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSubmitting ? 'Saving...' : 'Save Client'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </main>
  );
}

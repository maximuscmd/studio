
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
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
import { clientFormSchema, type Client, type ContactPerson } from '@/lib/schema';
import { ArrowLeft, PlusCircle, Trash2, Loader2, Eye, EyeOff } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { useClients } from '@/contexts/client-context';

type ClientFormValues = z.infer<typeof clientFormSchema>;

const defaultContactPerson = { username: '', firstName: '', lastName: '', email: '', phone: '', address: '', occupation: '', securityCode: 'solna1234' };


export default function EditClientPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const { clients, updateClient, loading: clientsLoading } = useClients();
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const clientId = Array.isArray(params.id) ? params.id[0] : params.id;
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
      contactPersons: [],
    },
  });
  
  const { control, watch } = form;

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "contactPersons",
  });
  
  const clientCode = watch('code');
  const clientName = watch('name');

  useEffect(() => {
    if (clientsLoading) {
      setLoading(true);
      return;
    }
    const client = clients.find(c => c.id === clientId);
    if (client) {
      form.reset({
          name: client.name || '',
          code: client.code || '',
          email: client.email || '',
          phone: client.phone || '',
          address: client.address || '',
          sector: client.sector || '',
          contactPersons: client.contactPersons?.length ? client.contactPersons.map(cp => ({
            ...cp,
            username: cp.username?.split('@')[0] || '',
            firstName: cp.firstName || '',
            lastName: cp.lastName || '',
            email: cp.email || '',
            phone: cp.phone || '',
            address: cp.address || '',
            occupation: cp.occupation || '',
            securityCode: cp.securityCode || 'solna1234',
            domicile: cp.domicile || '',
            placeOfBirth: cp.placeOfBirth || '',
            dateOfBirth: cp.dateOfBirth || null,
            ktpPhoto: cp.ktpPhoto || '',
            profilePhoto: cp.profilePhoto || '',
          })) : [defaultContactPerson],
      });
    }
    setLoading(false);
  }, [clientId, clients, form, clientsLoading]);

  const filterEmptyContactPersons = (contactPersons?: Partial<ContactPerson>[]) => {
    if (!contactPersons) return [];
    // Only keep contacts if they have a username, which is the primary identifier for login.
    return contactPersons.filter(p => p && typeof p.username === 'string' && p.username.trim() !== '');
  };
  
  const onSubmit = async (data: ClientFormValues) => {
    if (!clientId) return;
    setIsSubmitting(true);
    try {
      // Clean the main client data
      const cleanedData = {
        name: data.name,
        code: data.code || '',
        email: data.email || '',
        phone: data.phone || '',
        address: data.address || '',
        sector: data.sector || '',
      };

      // Filter and clean contact persons, and format the username
      const updatedData = { 
        ...cleanedData, 
        contactPersons: filterEmptyContactPersons(data.contactPersons).map(cp => ({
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

      await updateClient(clientId, updatedData);

      toast({
        title: 'Client Updated',
        description: `${data.name} has been successfully updated.`,
        action: (
           <Button variant="outline" size="sm" asChild>
              <Link href="/client-data"><Eye className="mr-2 h-4 w-4" />View List</Link>
           </Button>
        ),
      });
      router.push('/client-data');
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update client.',
        variant: 'destructive',
      });
      console.error("Error updating document: ", error);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  if (loading) {
    return (
      <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="outline" size="icon" asChild>
            <Link href="/client-data">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Edit Client</h1>
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-20 w-full" />
          </CardContent>
          <CardFooter className="flex justify-end gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-32" />
          </CardFooter>
        </Card>
      </main>
    );
  }

  return (
    <>
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="outline" size="icon" asChild>
          <Link href="/client-data">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Link>
        </Button>
        <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Edit Client</h1>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card>
            <CardHeader>
              <CardTitle>Client</CardTitle>
              <CardDescription>Update the client details below.</CardDescription>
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
                    <div className="absolute top-2 right-2 flex gap-1">
                      <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => remove(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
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
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </main>
    </>
  );
}

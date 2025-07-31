
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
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
import { engineerFormSchema } from '@/lib/schema';
import { ArrowLeft, Loader2, Eye, EyeOff, Check, ChevronsUpDown } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useEngineers } from '@/contexts/engineer-context';
import { useAuth } from '@/contexts/auth-context';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { useBranding } from '@/contexts/branding-context';

type EngineerFormValues = z.infer<typeof engineerFormSchema>;

const roles = [
    { value: 'engineer', label: 'Engineer' },
    { value: 'admin', label: 'Admin' },
];

export default function EditEngineerPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const { engineers, updateEngineer, loading: engineersLoading } = useEngineers();
  const { isAdmin } = useAuth();
  const { branding } = useBranding();
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const engineerId = Array.isArray(params.id) ? params.id[0] : params.id;
  const [showPassword, setShowPassword] = useState(false);
  const [isRolePopoverOpen, setIsRolePopoverOpen] = useState(false);

  const form = useForm<EngineerFormValues>({
    resolver: zodResolver(engineerFormSchema),
    defaultValues: {
      username: '',
      firstName: '',
      lastName: '',
      companyName: '',
      code: '',
      email: '',
      phone: '',
      address: '',
      specialization: '',
      securityCode: '',
      role: 'engineer',
    },
  });

  useEffect(() => {
    if (engineersLoading) {
      setLoading(true);
      return;
    }
    const engineer = engineers.find(e => e.id === engineerId);
    if (engineer) {
      const baseUsername = engineer.username.split('@')[0];
      form.reset({
        ...engineer,
        username: baseUsername,
        lastName: engineer.lastName || '',
        companyName: engineer.companyName || '',
        code: engineer.code || '',
        email: engineer.email || '',
        phone: engineer.phone || '',
        address: engineer.address || '',
        specialization: engineer.specialization || '',
      });
      setLoading(false);
    }
  }, [engineerId, engineers, form, engineersLoading]);

  const onSubmit = async (data: EngineerFormValues) => {
    if (!engineerId) return;
    setIsSubmitting(true);
    try {
      const fullUsername = `${data.username}@${branding.text || 'solna'}`;
      
      const cleanedData = {
        ...data,
        username: fullUsername,
        lastName: data.lastName || '',
        companyName: data.companyName || '',
        code: data.code || '',
        email: data.email || '',
        phone: data.phone || '',
        address: data.address || '',
        specialization: data.specialization || '',
      };

      await updateEngineer(engineerId, cleanedData);
      toast({
        title: 'Engineer Updated',
        description: `${data.firstName} ${data.lastName || ''} has been successfully updated.`,
        action: (
           <Button variant="outline" size="sm" asChild>
              <Link href="/engineer-data"><Eye className="mr-2 h-4 w-4" />View List</Link>
           </Button>
        ),
      });
      router.push('/engineer-data');
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update engineer.',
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
            <Link href="/engineer-data">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Edit Engineer</h1>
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
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="outline" size="icon" asChild>
          <Link href="/engineer-data">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Link>
        </Button>
        <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Edit Engineer</h1>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card>
            <CardHeader>
              <CardTitle>Engineer Information</CardTitle>
              <CardDescription>Update the engineer details below.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
               <div className="space-y-4 rounded-md border p-4">
                 <FormField
                  control={form.control}
                  name="companyName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. PT. Sentral Service" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <div className="relative">
                            <Input placeholder="e.g. johndoe" {...field} className="pr-24" value={field.value ?? ''} />
                            <div className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-muted-foreground">
                                @{branding.text || 'solna'}
                            </div>
                        </div>
                      </FormControl>
                      <FormDescription>The username used for login.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. John" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Doe" {...field} value={field.value ?? ''} />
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
                        <Input placeholder="e.g. ENG-001" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="specialization"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Specialization (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Electrical Engineer" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="securityCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Security Code (PIN)</FormLabel>
                      <FormControl>
                         <div className="relative">
                            <Input type={showPassword ? 'text' : 'password'} placeholder="****" {...field} value={field.value ?? ''} />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="absolute inset-y-0 right-0 h-full px-3 text-muted-foreground"
                              onClick={() => setShowPassword((prev) => !prev)}
                            >
                              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              <span className="sr-only">{showPassword ? 'Hide password' : 'Show password'}</span>
                            </Button>
                          </div>
                      </FormControl>
                      <FormDescription>A 4-digit PIN for technician login.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 {isAdmin && (
                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Role</FormLabel>
                        <Popover open={isRolePopoverOpen} onOpenChange={setIsRolePopoverOpen}>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                className={cn("w-full justify-between", !field.value && "text-muted-foreground")}
                              >
                                {field.value
                                  ? roles.find((role) => role.value === field.value)?.label
                                  : "Select role"}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                            <Command>
                              <CommandInput placeholder="Search role..." />
                              <CommandList>
                                <CommandEmpty>No role found.</CommandEmpty>
                                <CommandGroup>
                                  {roles.map((role) => (
                                    <CommandItem
                                      value={role.label}
                                      key={role.value}
                                      onSelect={() => {
                                        form.setValue("role", role.value as 'engineer' | 'admin');
                                        setIsRolePopoverOpen(false);
                                      }}
                                    >
                                      <Check
                                        className={cn("mr-2 h-4 w-4", role.value === field.value ? "opacity-100" : "opacity-0")}
                                      />
                                      {role.label}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                        <FormDescription>
                          Assign a role to this user. 'Admin' role gives full access.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="john.doe@example.com" {...field} value={field.value ?? ''} />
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
                        <Input placeholder="+1 234 567 890" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormDescription>
                        This number will be linked to WhatsApp.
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
                          value={field.value ?? ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
              <Button type="button" variant="secondary" asChild>
                <Link href="/engineer-data">Cancel</Link>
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
  );
}

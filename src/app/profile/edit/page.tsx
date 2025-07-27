
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/auth-context';
import { Loader2, Eye, EyeOff, Home, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useEngineers } from '@/contexts/engineer-context';
import { useClients } from '@/contexts/client-context';
import { Alert, AlertDescription } from '@/components/ui/alert';

const technicianProfileSchema = z.object({
  firstName: z.string().min(2, "First name is required."),
  lastName: z.string().optional(),
  email: z.string().email("Invalid email address.").optional().or(z.literal('')),
  phone: z.string().optional(),
  specialization: z.string().optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().optional(),
  confirmPassword: z.string().optional(),
}).refine(data => {
  if (data.newPassword) {
    return data.newPassword === data.confirmPassword;
  }
  return true;
}, {
  message: "New passwords do not match.",
  path: ["confirmPassword"],
}).refine(data => {
    if (data.newPassword && data.newPassword.length > 0) {
        return data.newPassword.length >= 4;
    }
    return true;
}, {
    message: "New password must be at least 4 characters.",
    path: ["newPassword"],
});


const clientProfileSchema = z.object({
  firstName: z.string().min(2, "First name is required."),
  lastName: z.string().optional(),
  email: z.string().email("Invalid email address.").optional().or(z.literal('')),
  phone: z.string().optional(),
  occupation: z.string().optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().optional(),
  confirmPassword: z.string().optional(),
}).refine(data => {
  if (data.newPassword) {
    return data.newPassword === data.confirmPassword;
  }
  return true;
}, {
  message: "New passwords do not match.",
  path: ["confirmPassword"],
}).refine(data => {
    if (data.newPassword && data.newPassword.length > 0) {
        return data.newPassword.length >= 4;
    }
    return true;
}, {
    message: "New password must be at least 4 characters.",
    path: ["newPassword"],
});


type TechnicianFormValues = z.infer<typeof technicianProfileSchema>;
type ClientFormValues = z.infer<typeof clientProfileSchema>;

export default function EditProfilePage() {
  const router = useRouter();
  const { authenticatedTechnician, authenticatedClient, loading: authLoading, logout } = useAuth();
  const { updateEngineer, loading: engineerLoading } = useEngineers();
  const { updateClient, loading: clientLoading } = useClients();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const isTechnician = !!authenticatedTechnician;
  const isClient = !!authenticatedClient;

  const form = useForm({
    resolver: zodResolver(isTechnician ? technicianProfileSchema : clientProfileSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      specialization: '',
      occupation: '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (authLoading) return; // Wait until auth state is confirmed

    if (authenticatedTechnician) {
      form.reset({
        firstName: authenticatedTechnician.firstName,
        lastName: authenticatedTechnician.lastName || '',
        email: authenticatedTechnician.email || '',
        phone: authenticatedTechnician.phone || '',
        specialization: authenticatedTechnician.specialization || '',
      });
    } else if (authenticatedClient) {
      form.reset({
        firstName: authenticatedClient.contact.firstName,
        lastName: authenticatedClient.contact.lastName || '',
        email: authenticatedClient.contact.email || '',
        phone: authenticatedClient.contact.phone || '',
        occupation: authenticatedClient.contact.occupation || '',
      });
    }
  }, [authenticatedTechnician, authenticatedClient, authLoading, form]);
  
  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    let passwordChanged = false;

    try {
        if (data.newPassword) {
            if (isTechnician) {
                if (authenticatedTechnician?.securityCode !== data.currentPassword) {
                    throw new Error("Current password does not match.");
                }
            } else if (isClient) {
                 if (authenticatedClient?.contact.securityCode !== data.currentPassword) {
                    throw new Error("Current password does not match.");
                }
            }
            passwordChanged = true;
        }

        if (isTechnician && authenticatedTechnician) {
            const updateData: any = {
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                phone: data.phone,
                specialization: data.specialization
            };
            if (passwordChanged) {
                updateData.securityCode = data.newPassword;
            }
            await updateEngineer(authenticatedTechnician.id, updateData);
        } else if (isClient && authenticatedClient) {
            const { client, contact } = authenticatedClient;
            const updatedContact = {
                ...contact,
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                phone: data.phone,
                occupation: data.occupation,
                securityCode: passwordChanged ? data.newPassword : contact.securityCode,
            };
            const updatedContactPersons = client.contactPersons?.map(cp => 
                cp.username === contact.username ? updatedContact : cp
            ) || [updatedContact];
            
            await updateClient(client.id, { contactPersons: updatedContactPersons });
        }
        
        toast({ title: 'Profile Updated', description: 'Your profile has been successfully updated.' });

        if (passwordChanged) {
            toast({ title: 'Password Changed', description: 'Please log in again with your new password.' });
            logout(true); // Prevent navigation loop
        } else {
            router.push('/');
        }
    } catch (error: any) {
        toast({ title: 'Update Failed', description: error.message || 'An error occurred.', variant: 'destructive' });
    } finally {
        setIsSubmitting(false);
    }
  };

  const user = authenticatedTechnician || authenticatedClient?.contact;
  const isDefaultPassword = user?.securityCode === 'solna1234';

  if (authLoading || (!isTechnician && !isClient)) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-24">
        <Loader2 className="h-16 w-16 animate-spin" />
      </main>
    );
  }

  return (
    <>
      <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="outline" size="icon" asChild>
            <Link href="/">
              <Home className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Edit Profile</h1>
        </div>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-2xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>Update your personal details here.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField control={form.control} name="firstName" render={({ field }) => (<FormItem><FormLabel>First Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                  <FormField control={form.control} name="lastName" render={({ field }) => (<FormItem><FormLabel>Last Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                  <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>)} />
                  <FormField control={form.control} name="phone" render={({ field }) => (<FormItem><FormLabel>Phone</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                  {isTechnician && <FormField control={form.control} name="specialization" render={({ field }) => (<FormItem><FormLabel>Specialization</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />}
                  {isClient && <FormField control={form.control} name="occupation" render={({ field }) => (<FormItem><FormLabel>Occupation</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Change Security Code / Password</CardTitle>
                <CardDescription>Leave these fields blank if you do not wish to change your password.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {isDefaultPassword && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Your account is using a default password. For security, please change it now.
                    </AlertDescription>
                  </Alert>
                )}
                <FormField
                  control={form.control}
                  name="currentPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Current Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input type={showCurrentPassword ? 'text' : 'password'} {...field} />
                          <Button type="button" variant="ghost" size="icon" className="absolute inset-y-0 right-0 h-full px-3" onClick={() => setShowCurrentPassword(p => !p)}>
                            {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="newPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>New Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input type={showNewPassword ? 'text' : 'password'} {...field} />
                          <Button type="button" variant="ghost" size="icon" className="absolute inset-y-0 right-0 h-full px-3" onClick={() => setShowNewPassword(p => !p)}>
                            {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirm New Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input type={showConfirmPassword ? 'text' : 'password'} {...field} />
                          <Button type="button" variant="ghost" size="icon" className="absolute inset-y-0 right-0 h-full px-3" onClick={() => setShowConfirmPassword(p => !p)}>
                            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
              <CardFooter className="flex justify-end">
                <Button type="submit" disabled={isSubmitting || engineerLoading || clientLoading}>
                  {(isSubmitting || engineerLoading || clientLoading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Changes
                </Button>
              </CardFooter>
            </Card>
          </form>
        </Form>
      </main>
    </>
  );
}

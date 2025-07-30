
'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/auth-context';
import { Loader2, Eye, EyeOff, Home, AlertCircle, Upload, Camera, UserCog } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useEngineers } from '@/contexts/engineer-context';
import { useClients } from '@/contexts/client-context';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CameraDialog } from '@/components/camera-dialog';
import { format, parse, isValid } from 'date-fns';
import type { Engineer, ContactPerson } from '@/lib/schema';

const fileToDataUri = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const profileSchemaBase = z.object({
  firstName: z.string().min(2, "First name is required."),
  lastName: z.string().optional(),
  email: z.string().email("Invalid email address.").optional().or(z.literal('')),
  phone: z.string().optional(),
  domicile: z.string().optional(),
  placeOfBirth: z.string().optional(),
  dateOfBirth: z.date().optional().nullable(),
  currentPassword: z.string().optional(),
  newPassword: z.string().optional(),
  confirmPassword: z.string().optional(),
});

const technicianProfileSchema = profileSchemaBase.extend({
  specialization: z.string().optional(),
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

const clientProfileSchema = profileSchemaBase.extend({
  occupation: z.string().optional(),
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

type ProfileFormValues = z.infer<typeof technicianProfileSchema> & z.infer<typeof clientProfileSchema>;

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
  
  const ktpInputRef = useRef<HTMLInputElement>(null);
  const profilePhotoInputRef = useRef<HTMLInputElement>(null);
  const [isCameraDialogOpen, setIsCameraDialogOpen] = useState(false);

  const [ktpPhotoPreview, setKtpPhotoPreview] = useState<string | null>(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string | null>(null);

  const isTechnician = !!authenticatedTechnician;
  const isClient = !!authenticatedClient;

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(isTechnician ? technicianProfileSchema : clientProfileSchema),
    defaultValues: {
      firstName: '', lastName: '', email: '', phone: '',
      specialization: '', occupation: '',
      domicile: '', placeOfBirth: '', dateOfBirth: null,
      currentPassword: '', newPassword: '', confirmPassword: '',
    },
  });
  
  const { control, setValue, getValues, watch } = form;

  const user = isTechnician ? authenticatedTechnician : authenticatedClient?.contact;

  useEffect(() => {
    if (authLoading) return;

    if (user) {
      form.reset({
        ...user,
        dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth) : null,
      });
      setProfilePhotoPreview(user.profilePhoto || null);
      setKtpPhotoPreview(user.ktpPhoto || null);
    }
  }, [user, authLoading, form]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, fieldName: 'ktpPhoto' | 'profilePhoto') => {
      const file = e.target.files?.[0];
      if (file) {
          try {
              const dataUri = await fileToDataUri(file);
              
              if (fieldName === 'profilePhoto') setProfilePhotoPreview(dataUri);
              if (fieldName === 'ktpPhoto') setKtpPhotoPreview(dataUri);

              // Directly save to Firestore
              if (isTechnician) {
                  await updateEngineer(authenticatedTechnician!.id, { [fieldName]: dataUri });
              } else if (isClient) {
                  const { client, contact } = authenticatedClient!;
                  const updatedContact = { ...contact, [fieldName]: dataUri };
                  const updatedContactPersons = client.contactPersons?.map(cp => cp.username === contact.username ? updatedContact : cp) || [updatedContact];
                  await updateClient(client.id, { contactPersons: updatedContactPersons });
              }

              toast({ title: `${fieldName === 'ktpPhoto' ? 'KTP Photo' : 'Profile Photo'} Updated`, description: "Your new photo has been saved." });
          } catch (error) {
              toast({ title: "Upload Failed", description: "Could not read or save the file.", variant: "destructive" });
          }
      }
  };
  
  const handlePhotoFromCamera = async (dataUri: string) => {
    try {
        setProfilePhotoPreview(dataUri);

        // Directly save to Firestore
        if (isTechnician) {
            await updateEngineer(authenticatedTechnician!.id, { profilePhoto: dataUri });
        } else if (isClient) {
            const { client, contact } = authenticatedClient!;
            const updatedContact = { ...contact, profilePhoto: dataUri };
            const updatedContactPersons = client.contactPersons?.map(cp => cp.username === contact.username ? updatedContact : cp) || [updatedContact];
            await updateClient(client.id, { contactPersons: updatedContactPersons });
        }
        toast({ title: 'Profile Photo Captured', description: 'Your new profile photo has been saved.' });
    } catch (error) {
        toast({ title: 'Save Failed', description: 'Could not save the captured photo.', variant: 'destructive' });
    } finally {
        setIsCameraDialogOpen(false);
    }
  };

  const onSubmit = async (data: ProfileFormValues) => {
    setIsSubmitting(true);
    let passwordChanged = false;

    try {
        if (data.newPassword) {
            if (user?.securityCode !== data.currentPassword) {
                throw new Error("Current password does not match.");
            }
            passwordChanged = true;
        }

        const updateData: Partial<ProfileFormValues> = {};
        
        // Define which fields to check for updates
        const fieldsToUpdate: (keyof ProfileFormValues)[] = [
            'firstName', 'lastName', 'email', 'phone', 'domicile', 'placeOfBirth', 'dateOfBirth'
        ];
        if (isTechnician) fieldsToUpdate.push('specialization');
        if (isClient) fieldsToUpdate.push('occupation');

        // Compare form data with original user data to build the update object
        fieldsToUpdate.forEach(key => {
            const formValue = getValues(key);
            const userValue = (user as any)?.[key];
            
            // Special handling for dates
            if (key === 'dateOfBirth') {
                const formDate = formValue ? format(new Date(formValue), 'yyyy-MM-dd') : null;
                const userDate = userValue ? format(new Date(userValue), 'yyyy-MM-dd') : null;
                if (formDate !== userDate) {
                    (updateData as any)[key] = formValue;
                }
            } else if (formValue !== userValue) {
                (updateData as any)[key] = formValue;
            }
        });
        
        if (passwordChanged && data.newPassword) {
            updateData.securityCode = data.newPassword;
        }

        if (Object.keys(updateData).length > 0) {
            if (isTechnician && authenticatedTechnician) {
                await updateEngineer(authenticatedTechnician.id, updateData as Partial<Engineer>);
            } else if (isClient && authenticatedClient) {
                const { client, contact } = authenticatedClient;
                const updatedContact = { ...contact, ...updateData };
                
                const updatedContactPersons = client.contactPersons?.map(cp => 
                    cp.username === contact.username ? updatedContact : cp
                ) || [updatedContact];
                
                await updateClient(client.id, { contactPersons: updatedContactPersons });
            }
        }
        
        toast({ title: 'Profile Updated', description: 'Your profile has been successfully updated.' });

        if (passwordChanged) {
            toast({ title: 'Password Changed', description: 'Please log in again with your new password.' });
            logout(true); 
        } else {
            router.push('/');
        }
    } catch (error: any) {
        toast({ title: 'Update Failed', description: error.message || 'An error occurred.', variant: 'destructive' });
    } finally {
        setIsSubmitting(false);
    }
  };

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
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-4xl mx-auto">
              <Card>
                <CardHeader>
                  <CardTitle>Personal Information</CardTitle>
                  <CardDescription>Update your personal details here.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                    <FormField control={form.control} name="firstName" render={({ field }) => (<FormItem><FormLabel>First Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="lastName" render={({ field }) => (<FormItem><FormLabel>Last Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="phone" render={({ field }) => (<FormItem><FormLabel>Phone</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                    {isTechnician && <FormField control={form.control} name="specialization" render={({ field }) => (<FormItem><FormLabel>Specialization</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />}
                    {isClient && <FormField control={form.control} name="occupation" render={({ field }) => (<FormItem><FormLabel>Occupation</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />}
                    <FormField control={form.control} name="domicile" render={({ field }) => (<FormItem className="md:col-span-2"><FormLabel>Domicile (Optional)</FormLabel><FormControl><Input placeholder="e.g. Jakarta, Indonesia" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="placeOfBirth" render={({ field }) => (<FormItem><FormLabel>Place of Birth (Optional)</FormLabel><FormControl><Input placeholder="e.g. Surabaya" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    
                     <Controller
                        control={control}
                        name="dateOfBirth"
                        render={({ field: { onChange, value, ...rest } }) => {
                            const dateValue = value && isValid(new Date(value)) ? format(new Date(value), 'yyyy-MM-dd') : '';
                            return (
                                <FormItem>
                                    <FormLabel>Date of Birth (Optional)</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="text"
                                            placeholder="e.g. 1990-12-31"
                                            onFocus={(e) => e.target.type = 'date'}
                                            onBlur={(e) => e.target.type = 'text'}
                                            {...rest}
                                            value={dateValue}
                                            onChange={(e) => {
                                                const date = parse(e.target.value, 'yyyy-MM-dd', new Date());
                                                if (isValid(date)) {
                                                    onChange(date);
                                                } else {
                                                    onChange(null);
                                                }
                                            }}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            );
                        }}
                    />

                       <div className="space-y-2">
                          <FormLabel>Profile Photo (Optional)</FormLabel>
                          <div className="flex items-center gap-4">
                              <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center overflow-hidden">
                                  {profilePhotoPreview ? <Image src={profilePhotoPreview} alt="Profile" width={96} height={96} className="object-cover" /> : <UserCog className="h-12 w-12 text-muted-foreground" />}
                              </div>
                              <div className="flex flex-col gap-2">
                                  <Button type="button" variant="outline" onClick={() => setIsCameraDialogOpen(true)}>
                                      <Camera className="mr-2 h-4 w-4" /> Take Photo
                                  </Button>
                                  <Button type="button" variant="outline" onClick={() => profilePhotoInputRef.current?.click()}>
                                      <Upload className="mr-2 h-4 w-4" /> Upload
                                  </Button>
                              </div>
                              <input type="file" ref={profilePhotoInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'profilePhoto')} />
                          </div>
                      </div>
                       <div className="space-y-2">
                          <FormLabel>KTP Photo (Optional)</FormLabel>
                          <div className="flex items-center gap-4">
                              <div className="w-40 h-24 bg-muted rounded-md flex items-center justify-center overflow-hidden">
                                  {ktpPhotoPreview ? <Image src={ktpPhotoPreview} alt="KTP" width={160} height={96} className="object-contain" /> : <Camera className="h-12 w-12 text-muted-foreground" />}
                              </div>
                              <Button type="button" variant="outline" onClick={() => ktpInputRef.current?.click()}>
                                  <Upload className="mr-2 h-4 w-4" /> Upload
                              </Button>
                              <input type="file" ref={ktpInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'ktpPhoto')} />
                          </div>
                      </div>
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
       <CameraDialog
        isOpen={isCameraDialogOpen}
        onClose={() => setIsCameraDialogOpen(false)}
        onSave={handlePhotoFromCamera}
      />
    </>
  );
}


'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useForm, Controller, useFormContext, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/auth-context';
import { Loader2, Eye, EyeOff, Home, AlertCircle, Upload, Camera, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useEngineers } from '@/contexts/engineer-context';
import { useClients } from '@/contexts/client-context';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CameraDialog } from '@/components/camera-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from 'date-fns';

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
  dateOfBirth: z.date().optional(),
  ktpPhoto: z.string().optional(),
  profilePhoto: z.string().optional(),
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

const DateOfBirthSelector = ({ control }: { control: any }) => {
    const { watch, setValue } = useFormContext<ProfileFormValues>();
    const dateOfBirth = watch('dateOfBirth');

    const [day, setDay] = useState<string | undefined>(dateOfBirth ? String(dateOfBirth.getDate()) : undefined);
    const [month, setMonth] = useState<string | undefined>(dateOfBirth ? String(dateOfBirth.getMonth()) : undefined);
    const [year, setYear] = useState<string | undefined>(dateOfBirth ? String(dateOfBirth.getFullYear()) : undefined);
    
    useEffect(() => {
        if(dateOfBirth) {
            setDay(String(dateOfBirth.getDate()));
            setMonth(String(dateOfBirth.getMonth()));
            setYear(String(dateOfBirth.getFullYear()));
        }
    }, [dateOfBirth]);
    
    const updateDate = (d?: string, m?: string, y?: string) => {
        const currentDay = d || day;
        const currentMonth = m || month;
        const currentYear = y || year;

        if (currentDay && currentMonth && currentYear) {
            const newDate = new Date(Number(currentYear), Number(currentMonth), Number(currentDay));
            if (!isNaN(newDate.getTime())) {
                setValue('dateOfBirth', newDate, { shouldValidate: true, shouldDirty: true });
            }
        }
    };
    
    const years = Array.from({ length: 100 }, (_, i) => new Date().getFullYear() - i);
    const months = Array.from({ length: 12 }, (_, i) => ({ value: String(i), label: format(new Date(0, i), 'MMMM') }));
    const daysInMonth = (y?: string, m?: string) => {
        if (y && m) {
            return new Date(Number(y), Number(m) + 1, 0).getDate();
        }
        return 31;
    };
    const days = Array.from({ length: daysInMonth(year, month) }, (_, i) => i + 1);

    return (
        <div className="md:col-span-2">
            <FormLabel>Date of Birth</FormLabel>
            <div className="grid grid-cols-3 gap-2 mt-2">
                 <Select value={day} onValueChange={(value) => { setDay(value); updateDate(value, month, year); }}>
                    <SelectTrigger><SelectValue placeholder="Day" /></SelectTrigger>
                    <SelectContent>
                        {days.map(d => <SelectItem key={d} value={String(d)}>{d}</SelectItem>)}
                    </SelectContent>
                </Select>
                 <Select value={month} onValueChange={(value) => { setMonth(value); updateDate(day, value, year); }}>
                    <SelectTrigger><SelectValue placeholder="Month" /></SelectTrigger>
                    <SelectContent>
                        {months.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                    </SelectContent>
                </Select>
                 <Select value={year} onValueChange={(value) => { setYear(value); updateDate(day, month, value); }}>
                    <SelectTrigger><SelectValue placeholder="Year" /></SelectTrigger>
                    <SelectContent>
                        {years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
             <FormField
                control={control}
                name="dateOfBirth"
                render={() => <FormMessage className="mt-2" />}
            />
        </div>
    );
};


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

  const isTechnician = !!authenticatedTechnician;
  const isClient = !!authenticatedClient;

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(isTechnician ? technicianProfileSchema : clientProfileSchema),
    defaultValues: {
      firstName: '', lastName: '', email: '', phone: '',
      specialization: '', occupation: '',
      domicile: '', placeOfBirth: '', dateOfBirth: undefined,
      ktpPhoto: '', profilePhoto: '',
      currentPassword: '', newPassword: '', confirmPassword: '',
    },
  });

  const { control, watch, setValue } = form;
  const ktpPhoto = watch('ktpPhoto');
  const profilePhoto = watch('profilePhoto');

  useEffect(() => {
    if (authLoading) return; // Wait until auth state is confirmed

    const user = isTechnician ? authenticatedTechnician : authenticatedClient?.contact;

    if (user) {
      form.reset({
        ...user,
        dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth) : undefined,
      });
    }
  }, [isTechnician, authenticatedTechnician, authenticatedClient, authLoading, form]);
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, fieldName: 'ktpPhoto' | 'profilePhoto') => {
      const file = e.target.files?.[0];
      if (file) {
          try {
              const dataUri = await fileToDataUri(file);
              setValue(fieldName, dataUri, { shouldValidate: true, shouldDirty: true });
              toast({ title: `${fieldName === 'ktpPhoto' ? 'KTP Photo' : 'Profile Photo'} Uploaded` });
          } catch (error) {
              toast({ title: "Upload Failed", description: "Could not read the file.", variant: "destructive" });
          }
      }
  };
  
  const handlePhotoFromCamera = (dataUri: string) => {
    setValue('profilePhoto', dataUri, { shouldValidate: true, shouldDirty: true });
    toast({ title: 'Profile Photo Captured', description: 'Your new profile photo has been set.' });
  };


  const onSubmit = async (data: ProfileFormValues) => {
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

        const cleanData: any = { ...data };
        if (cleanData.dateOfBirth === undefined || cleanData.dateOfBirth === null) {
            cleanData.dateOfBirth = null;
        }

        if (isTechnician && authenticatedTechnician) {
            const updateData: any = { ...cleanData };
            if (!passwordChanged) delete updateData.securityCode;
            else updateData.securityCode = data.newPassword;

            await updateEngineer(authenticatedTechnician.id, updateData);
        } else if (isClient && authenticatedClient) {
            const { client, contact } = authenticatedClient;
            const updatedContact = {
                ...contact,
                ...cleanData,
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
        <FormProvider {...form}>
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
                    <FormField control={form.control} name="domicile" render={({ field }) => (<FormItem className="md:col-span-2"><FormLabel>Domicile</FormLabel><FormControl><Input placeholder="e.g. Jakarta, Indonesia" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="placeOfBirth" render={({ field }) => (<FormItem><FormLabel>Place of Birth</FormLabel><FormControl><Input placeholder="e.g. Surabaya" {...field} /></FormControl><FormMessage /></FormItem>)} />
                    
                    <DateOfBirthSelector control={control} />

                       <div className="space-y-2">
                          <FormLabel>Profile Photo</FormLabel>
                          <div className="flex items-center gap-4">
                              <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center overflow-hidden">
                                  {profilePhoto ? <Image src={profilePhoto} alt="Profile" width={96} height={96} className="object-cover" /> : <User className="h-12 w-12 text-muted-foreground" />}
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
                          <FormLabel>KTP Photo</FormLabel>
                          <div className="flex items-center gap-4">
                              <div className="w-40 h-24 bg-muted rounded-md flex items-center justify-center overflow-hidden">
                                  {ktpPhoto ? <Image src={ktpPhoto} alt="KTP" width={160} height={96} className="object-contain" /> : <Camera className="h-12 w-12 text-muted-foreground" />}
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
        </FormProvider>
      </main>
       <CameraDialog
        isOpen={isCameraDialogOpen}
        onClose={() => setIsCameraDialogOpen(false)}
        onSave={handlePhotoFromCamera}
      />
    </>
  );
}

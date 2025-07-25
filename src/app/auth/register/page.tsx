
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
import { engineerRegistrationSchema } from '@/lib/schema';
import { Loader2, LogIn, Eye, EyeOff } from 'lucide-react';
import { useEngineers } from '@/contexts/engineer-context';
import { useAuth } from '@/contexts/auth-context';

type EngineerFormValues = z.infer<typeof engineerRegistrationSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { addEngineer, loading: engineersLoading } = useEngineers();
  const { login, authenticatedTechnician } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const form = useForm<EngineerFormValues>({
    resolver: zodResolver(engineerRegistrationSchema),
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
      confirmSecurityCode: '',
    },
  });

  useEffect(() => {
    if (authenticatedTechnician) {
      router.push('/');
    }
  }, [authenticatedTechnician, router]);

  const onSubmit = async (data: EngineerFormValues) => {
    setIsSubmitting(true);
    try {
      const { confirmSecurityCode, ...engineerData } = data;
      const newEngineer = await addEngineer(engineerData);

      toast({
        title: 'Registration Successful',
        description: `Welcome, ${data.firstName}! You have been successfully registered.`,
      });

      // Automatically log in the new technician
      const loginResult = await login(newEngineer.username, data.securityCode);
      if (loginResult.success) {
         router.push('/');
      } else {
         router.push('/auth/technician');
      }
      
    } catch (error) {
       toast({
        title: 'Error',
        description: 'An unexpected error occurred during registration.',
        variant: 'destructive',
      });
       console.error("Error adding document: ", error);
    } finally {
        setIsSubmitting(false);
    }
  };
  
  if (authenticatedTechnician) {
      return (
        <main className="flex min-h-screen flex-col items-center justify-center p-24">
            <Loader2 className="h-16 w-16 animate-spin" />
        </main>
      );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-6 md:p-8">
       <div className="absolute top-4 right-4">
          <Button asChild variant="outline">
            <Link href="/">
                Admin Dashboard
            </Link>
          </Button>
       </div>
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Technician Registration</CardTitle>
          <CardDescription>Create a new technician account. All fields are optional except for name and security code.</CardDescription>
        </CardHeader>
        <CardContent>
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                    <FormField
                      control={form.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Username</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. johndoe" {...field} />
                          </FormControl>
                          <FormDescription>This will be used for login.</FormDescription>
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
                            <Input placeholder="e.g. John" {...field} />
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
                        <FormLabel>Last Name</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g. Doe" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="companyName"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Company</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g. PT. Sentral Service" {...field} />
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
                        <FormLabel>Specialization</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g. Electrical Engineer" {...field} />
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
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                            <Input type="email" placeholder="john.doe@example.com" {...field} />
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
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                            <Input placeholder="+1 234 567 890" {...field} />
                        </FormControl>
                        <FormDescription>This number can be used for WhatsApp.</FormDescription>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                     <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                        <FormItem className="md:col-span-2">
                        <FormLabel>Address</FormLabel>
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
                     <FormField
                    control={form.control}
                    name="securityCode"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Security Code (PIN)</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input type={showPassword ? 'text' : 'password'} placeholder="****" {...field} />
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
                      <FormField
                    control={form.control}
                    name="confirmSecurityCode"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Confirm Security Code</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input type={showConfirmPassword ? 'text' : 'password'} placeholder="****" {...field} />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="absolute inset-y-0 right-0 h-full px-3 text-muted-foreground"
                              onClick={() => setShowConfirmPassword((prev) => !prev)}
                            >
                              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              <span className="sr-only">{showConfirmPassword ? 'Hide password' : 'Show password'}</span>
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                </div>
                 <CardFooter className="flex flex-col sm:flex-row justify-between items-center p-0 pt-6">
                    <p className="text-sm text-muted-foreground mb-4 sm:mb-0">
                        Already have an account?{' '}
                        <Link href="/auth/technician" className="underline hover:text-primary">
                            Login here
                        </Link>
                    </p>
                    <Button type="submit" disabled={isSubmitting || engineersLoading} className="w-full sm:w-auto">
                        {(isSubmitting || engineersLoading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {isSubmitting ? 'Registering...' : 'Register and Login'}
                    </Button>
                </CardFooter>
            </form>
            </Form>
        </CardContent>
      </Card>
    </main>
  );
}

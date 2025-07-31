
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/auth-context';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useClients } from '@/contexts/client-context';
import Link from 'next/link';

const changePasswordSchema = z.object({
  newPassword: z.string().min(4, 'New PIN must be at least 4 characters.'),
  confirmPassword: z.string().min(4, 'Please confirm your new PIN.'),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "PINs do not match.",
  path: ["confirmPassword"],
});

type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export default function ChangePasswordPage() {
  const router = useRouter();
  const { authenticatedClient, logout } = useAuth();
  const { updateClient } = useClients();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data: ChangePasswordFormValues) => {
    if (!authenticatedClient) {
      toast({ title: "Error", description: "You are not logged in.", variant: "destructive" });
      router.push('/auth/technician');
      return;
    }

    setIsSubmitting(true);
    try {
      const { client, contact } = authenticatedClient;
      
      const updatedContactPersons = client.contactPersons?.map(cp => 
        cp.username === contact.username 
          ? { ...cp, securityCode: data.newPassword }
          : cp
      ) || [];
      
      await updateClient(client.id, { contactPersons: updatedContactPersons });

      toast({
        title: 'Password Changed Successfully',
        description: 'Please log in again with your new PIN.',
      });

      // Force logout and redirect to login page
      logout(true); // pass true to prevent navigation loop

    } catch (error) {
      console.error("Failed to change password:", error);
      toast({ title: 'Error', description: 'Failed to update your password.', variant: 'destructive' });
      setIsSubmitting(false);
    }
  };
  
  if (!authenticatedClient) {
      return (
        <main className="flex min-h-screen flex-col items-center justify-center p-24">
            <p>Redirecting to login...</p>
            <Loader2 className="h-8 w-8 animate-spin mt-4" />
        </main>
      );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Change Your PIN</CardTitle>
          <CardDescription>For security, you must change the default PIN before proceeding.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-6">
                <FormField
                  control={form.control}
                  name="newPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>New Security Code (PIN)</FormLabel>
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
                          </Button>
                        </div>
                      </FormControl>
                      <FormDescription>Enter a new 4-digit PIN.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirm New PIN</FormLabel>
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
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSubmitting ? 'Saving...' : 'Save and Continue'}
              </Button>
               <Button type="button" variant="link" className="w-full" asChild>
                  <Link href="/">Change Password Later</Link>
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </main>
  );
}

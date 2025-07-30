
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/auth-context';
import { Loader2, Eye, EyeOff, Home } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { useBranding } from '@/contexts/branding-context';
import Image from 'next/image';
import { useEngineers } from '@/contexts/engineer-context';
import { useClients } from '@/contexts/client-context';

const loginSchema = z.object({
  username: z.string().min(1, 'Please enter your username.'),
  password: z.string().min(1, 'Please enter your password.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function UnifiedLoginPage() {
  const router = useRouter();
  const { login, isAdmin } = useAuth();
  const { engineers, loading: engineersLoading } = useEngineers();
  const { clients, loading: clientsLoading } = useClients();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { branding, logo, loading: brandingLoading } = useBranding();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    if (engineersLoading || clientsLoading) {
        toast({
            title: 'Please wait',
            description: 'Authentication data is still loading. Please try again in a moment.',
            variant: 'destructive'
        });
        return;
    }
    setIsSubmitting(true);
    
    // Check if the input username already contains the '@' symbol.
    // If not, it's likely a technician login, so we append the company name.
    const fullUsername = data.username.includes('@') 
        ? data.username 
        : `${data.username}@${branding.text || 'solna'}`;

    const result = await login(fullUsername, data.password, engineers, clients);
    
    if (result.success) {
      toast({
        title: 'Login Successful',
        description: `Welcome, ${result.name}!`,
      });

      if (result.forcePasswordChange) {
        router.push('/auth/change-password');
      } else {
        router.push('/'); // Redirect to the main dashboard
      }
    } else {
        toast({
            title: 'Login Failed',
            description: result.message,
            variant: 'destructive',
        });
    }

    setIsSubmitting(false);
  };

  return (
    <>
      <main className="flex min-h-screen flex-col items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex flex-col items-center justify-center text-center gap-4 mb-4">
              {logo && <Image src={logo} alt="Company Logo" width={60} height={60} className="rounded-md object-contain" />}
              {!brandingLoading && (
                 <h1 
                  className="font-headline tracking-tight"
                  style={{
                    fontSize: `${branding.fontSize * 0.8}px`,
                    color: branding.color,
                    fontFamily: `'${branding.fontFamily}', sans-serif`,
                  }}
                >
                  {branding.text}
                </h1>
              )}
            </div>
            <div className="flex justify-between items-start">
                <div className="text-left">
                    <CardTitle className="text-2xl font-bold text-primary">Welcome</CardTitle>
                    <CardDescription>Enter your username and password to access your portal.</CardDescription>
                </div>
                {isAdmin && (
                    <Button asChild variant="outline" size="icon">
                        <Link href="/">
                            <Home className="h-4 w-4" />
                            <span className="sr-only">Dashboard</span>
                        </Link>
                    </Button>
                )}
            </div>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <div className="relative">
                            <Input placeholder="Enter your username" {...field} className="pr-24" />
                             <div className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-muted-foreground">
                                @{branding.text || 'solna'}
                            </div>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex justify-between items-center">
                          <FormLabel>Password / Security Code</FormLabel>
                          <Link href="/auth/forgot-password" passHref>
                            <Button variant="link" size="sm" className="p-0 h-auto text-xs">
                              Forgot password?
                            </Button>
                          </Link>
                      </div>
                      <FormControl>
                        <div className="relative">
                          <Input type={showPassword ? 'text' : 'password'} placeholder="••••" {...field} />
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
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isSubmitting || engineersLoading || clientsLoading}>
                  {(isSubmitting || engineersLoading || clientsLoading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isSubmitting ? 'Logging in...' : 'Login'}
                </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="flex justify-center p-4 border-t">
              <p className="text-sm text-muted-foreground">
                  Need an account?{' '}
                  <Link href="/auth/request-register" className="underline hover:text-primary">
                      Request to register an account
                  </Link>
              </p>
          </CardFooter>
        </Card>
      </main>
    </>
  );
}

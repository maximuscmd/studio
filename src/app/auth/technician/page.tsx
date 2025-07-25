
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { useEngineers } from '@/contexts/engineer-context';
import { useAuth } from '@/contexts/auth-context';
import { Check, ChevronsUpDown, Loader2, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';

const loginSchema = z.object({
  technicianId: z.string().min(1, 'Please select a technician.'),
  securityCode: z.string().min(1, 'Please enter your security code.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function TechnicianLoginPage() {
  const router = useRouter();
  const { engineers, loading: engineersLoading } = useEngineers();
  const { login } = useAuth();
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      technicianId: '',
      securityCode: '',
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    setIsSubmitting(true);
    const success = await login(data.technicianId, data.securityCode);
    if (success) {
      router.push('/'); // Redirect to the main dashboard
    }
    setIsSubmitting(false);
  };

  if (engineersLoading) {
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
          <CardTitle className="text-2xl font-bold">Technician Login</CardTitle>
          <CardDescription>Select your name and enter your security code to continue.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="technicianId"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Technician Name</FormLabel>
                    <Popover open={open} onOpenChange={setOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn('w-full justify-between', !field.value && 'text-muted-foreground')}
                          >
                            {field.value ? engineers.find((e) => e.id === field.value)?.firstName + ' ' + (engineers.find((e) => e.id === field.value)?.lastName || '') : 'Select technician'}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                        <Command>
                          <CommandInput placeholder="Search technician..." />
                          <CommandList>
                            <CommandEmpty>No technician found.</CommandEmpty>
                            <CommandGroup>
                              {engineers.map((engineer) => (
                                <CommandItem
                                  value={`${engineer.firstName} ${engineer.lastName || ''}`}
                                  key={engineer.id}
                                  onSelect={() => {
                                    form.setValue('technicianId', engineer.id);
                                    setOpen(false);
                                  }}
                                >
                                  <Check className={cn('mr-2 h-4 w-4', engineer.id === field.value ? 'opacity-100' : 'opacity-0')} />
                                  {`${engineer.firstName} ${engineer.lastName || ''}`}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="securityCode"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex justify-between items-center">
                        <FormLabel>Security Code (PIN)</FormLabel>
                        <Link href="/auth/forgot-password" passHref>
                          <Button variant="link" size="sm" className="p-0 h-auto text-xs">
                            Forgot security code?
                          </Button>
                        </Link>
                    </div>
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
                Don't have an account?{' '}
                <Link href="/auth/register" className="underline hover:text-primary">
                    Register here
                </Link>
            </p>
             <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <p>
                    Are you a client?{' '}
                    <Link href="/auth/client" className="underline hover:text-primary">
                        Login here
                    </Link>
                </p>
                <span>or</span>
                 <p>
                    an admin?{' '}
                    <Link href="/auth/admin" className="underline hover:text-primary">
                        Login here
                    </Link>
                </p>
             </div>
        </CardFooter>
      </Card>
    </main>
  );
}

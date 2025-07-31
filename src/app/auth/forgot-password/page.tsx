
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useEngineers } from '@/contexts/engineer-context';
import { Check, ChevronsUpDown, Loader2, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { formatWhatsAppLink } from '@/lib/utils';

const forgotPasswordSchema = z.object({
  technicianId: z.string().min(1, 'Please select your name.'),
  method: z.enum(['email', 'phone'], { required_error: 'Please select a recovery method.' }),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const { engineers, loading: engineersLoading } = useEngineers();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      technicianId: '',
      method: 'email',
    },
  });

  const onSubmit = async (data: ForgotPasswordFormValues) => {
    setIsSubmitting(true);
    
    const technician = engineers.find(e => e.id === data.technicianId);
    if (!technician) {
      toast({ title: 'Error', description: 'Technician not found.', variant: 'destructive' });
      setIsSubmitting(false);
      return;
    }
    
    const destination = data.method === 'email' ? technician.email : technician.phone;

    if (!destination) {
        toast({
            title: 'Recovery Failed',
            description: `This technician does not have a registered ${data.method === 'email' ? 'email' : 'phone number'}.`,
            variant: 'destructive',
        });
        setIsSubmitting(false);
        return;
    }

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));

    if (data.method === 'phone') {
        const message = `Hello ${technician.firstName},\n\nWe received a request to reset your security code. Please contact your administrator to get a new code.`;
        const whatsappUrl = formatWhatsAppLink(destination, message);
        window.open(whatsappUrl, '_blank');
        toast({
            title: 'Redirecting to WhatsApp',
            description: `You are being redirected to WhatsApp to send a reset request.`,
        });
    } else {
         toast({
            title: 'Instructions Sent',
            description: `Recovery instructions have been sent to ${destination}. Please check your inbox.`,
        });
    }

    setIsSubmitting(false);
  };
  
  const selectedTechnician = engineers.find(e => e.id === form.watch('technicianId'));

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Forgot Security Code</CardTitle>
          <CardDescription>Select your name and we'll send you reset instructions.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="technicianId"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Your Name</FormLabel>
                    <Popover open={open} onOpenChange={setOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            disabled={engineersLoading}
                            className={cn('w-full justify-between', !field.value && 'text-muted-foreground')}
                          >
                            {field.value ? engineers.find((e) => e.id === field.value)?.firstName + ' ' + (engineers.find((e) => e.id === field.value)?.lastName || '') : 'Select your name'}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                        <Command>
                          <CommandInput placeholder="Search your name..." />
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
                name="method"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>Recovery Method</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex flex-col space-y-1"
                        disabled={!form.watch('technicianId')}
                      >
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="email" disabled={!selectedTechnician?.email} />
                          </FormControl>
                          <FormLabel className="font-normal">
                             Send to Email {selectedTechnician?.email ? `(${selectedTechnician.email})` : '(Not available)'}
                          </FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="phone" disabled={!selectedTechnician?.phone} />
                          </FormControl>
                          <FormLabel className="font-normal">
                            Send to WhatsApp {selectedTechnician?.phone ? `(${selectedTechnician.phone})` : '(Not available)'}
                          </FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSubmitting ? 'Sending...' : 'Send Reset Instructions'}
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="flex justify-center p-4">
             <Button variant="link" asChild>
                <Link href="/auth/technician">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Login
                </Link>
            </Button>
        </CardFooter>
      </Card>
    </main>
  );
}

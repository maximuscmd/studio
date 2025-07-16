'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem } from '@/components/ui/command';
import { useToast } from '@/hooks/use-toast';
import { reportFormSchema, type Client, type Report } from '@/lib/schema';
import { ArrowLeft, Home, ChevronsUpDown, Check } from 'lucide-react';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { cn } from '@/lib/utils';

type ReportFormValues = z.infer<typeof reportFormSchema>;

export default function NewReportPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [reports, setReports] = useLocalStorage<Report[]>('reports', []);
  const [clients] = useLocalStorage<Client[]>('clients', []);
  const [open, setOpen] = useState(false);

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      clientId: '',
      title: 'New Report', // Default title, can be changed later
      reportDate: new Date(),
    },
  });

  const onSubmit = (data: ReportFormValues) => {
    try {
      const selectedClient = clients.find(c => c.id === data.clientId);
      if (!selectedClient) {
        toast({ title: 'Error', description: 'Selected client not found.', variant: 'destructive' });
        return;
      }
      
      const newReport: Report = {
        ...data,
        id: Date.now().toString(),
        client: selectedClient,
        reportDate: data.reportDate.toISOString(),
        engineerIds: [], // Placeholder
      };
      setReports([...reports, newReport]);
      toast({
        title: 'Report Created',
        description: `A new report for ${selectedClient.name} has been created.`,
      });
      router.push('/report-data');
    } catch (error) {
       toast({
        title: 'Error',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
    }
  };

  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/" passHref>
          <Button variant="outline" size="icon">
            <Home className="h-4 w-4" />
            <span className="sr-only">Home</span>
          </Button>
        </Link>
        <Button variant="outline" size="icon" asChild>
          <Link href="/report-data">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Link>
        </Button>
        <h1 className="font-headline text-3xl font-semibold tracking-tight">New Report</h1>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card>
            <CardHeader>
              <CardTitle>Report Details</CardTitle>
              <CardDescription>Fill in the details to create a new report.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-4 rounded-md border p-4">
                  <FormField
                    control={form.control}
                    name="clientId"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Client Name</FormLabel>
                        <Popover open={open} onOpenChange={setOpen}>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                aria-expanded={open}
                                className={cn(
                                  "w-full justify-between",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value
                                  ? clients.find(client => client.id === field.value)?.name
                                  : "Select client"}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                            <Command>
                              <CommandInput placeholder="Search client..." />
                              <CommandEmpty>No client found.</CommandEmpty>
                              <CommandGroup>
                                {clients.map(client => (
                                  <CommandItem
                                    value={client.name}
                                    key={client.id}
                                    onSelect={() => {
                                      form.setValue('clientId', client.id)
                                      setOpen(false)
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        field.value === client.id ? "opacity-100" : "opacity-0"
                                      )}
                                    />
                                    {client.name}
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </Command>
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
              <Button type="button" variant="secondary" asChild>
                <Link href="/report-data">Cancel</Link>
              </Button>
              <Button type="submit">Create Report</Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </main>
  );
}

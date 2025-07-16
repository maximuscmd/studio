'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from "date-fns";
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { reportFormSchema, type Report, type ReportFormValues, type Engineer, type Client } from '@/lib/schema';
import { ArrowLeft, Home, CalendarIcon, Check, ChevronsUpDown } from 'lucide-react';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Calendar } from '@/components/ui/calendar';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';


export default function NewReportPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [reports, setReports] = useLocalStorage<Report[]>('reports', []);
  const [engineers, setEngineers] = useLocalStorage<Engineer[]>('engineers', []);
  const [clients, setClients] = useLocalStorage<Client[]>('clients', []);
  const [isClient, setIsClient] = useState(false);
  const [clientPopoverOpen, setClientPopoverOpen] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      title: '',
      reportNumber: '',
      clientId: '',
      client: {
        name: '',
        code: '',
        email: '',
        phone: '',
        address: ''
      },
      engineerIds: [],
      reportDate: undefined,
      content: '',
    },
  });

  const selectedClientId = form.watch('clientId');

  useEffect(() => {
    if (selectedClientId) {
      const selectedClient = clients.find(c => c.id === selectedClientId);
      if (selectedClient) {
        form.setValue('client', selectedClient);
      }
    }
  }, [selectedClientId, clients, form]);


  const onSubmit = (data: ReportFormValues) => {
    try {
      const selectedClient = clients.find(c => c.id === data.clientId);
      if (!selectedClient) {
        toast({ title: 'Error', description: 'Invalid client selected.', variant: 'destructive' });
        return;
      }

      const newReport: Report = {
        id: Date.now().toString(),
        reportDate: data.reportDate.toISOString(),
        title: data.title,
        reportNumber: data.reportNumber,
        client: selectedClient,
        engineerIds: data.engineerIds,
        content: data.content,
      };
      
      setReports([...reports, newReport]);

      toast({
        title: 'Report Created',
        description: `Report "${data.title}" has been successfully created.`,
      });
      router.push('/report-data');
    } catch (error) {
       toast({
        title: 'Error',
        description: 'An unexpected error occurred while creating the report.',
        variant: 'destructive',
      });
    }
  };
  
  if (!isClient) {
    return (
        <main className="flex-1 p-6 md:p-8">
            <div className="flex items-center gap-4 mb-8">
            <Skeleton className="h-10 w-10" />
            <Skeleton className="h-10 w-10" />
            <Skeleton className="h-8 w-48" />
            </div>
            <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-1/2" />
                    <Skeleton className="h-4 w-3/4" />
                </CardHeader>
                <CardContent className="space-y-4 mt-6">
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
    )
  }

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
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Report Details</CardTitle>
              <CardDescription>Fill in the details to create a new report.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-4 rounded-md border p-4">
                    <h3 className="text-lg font-medium">Client Company</h3>
                     <FormField
                        control={form.control}
                        name="clientId"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                            <FormLabel>Company Name</FormLabel>
                            <Popover open={clientPopoverOpen} onOpenChange={setClientPopoverOpen}>
                                <PopoverTrigger asChild>
                                <FormControl>
                                    <Button
                                    variant="outline"
                                    role="combobox"
                                    className={cn(
                                        "w-full justify-between",
                                        !field.value && "text-muted-foreground"
                                    )}
                                    >
                                    {field.value
                                        ? clients.find(
                                            (client) => client.id === field.value
                                        )?.name
                                        : "Select company..."}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                                <Command>
                                    <CommandInput placeholder="Search company..." />
                                    <CommandList>
                                        <CommandEmpty>No company found.</CommandEmpty>
                                        <CommandGroup>
                                        {clients.map((client) => (
                                            <CommandItem
                                            value={client.name}
                                            key={client.id}
                                            onSelect={() => {
                                                form.setValue("clientId", client.id);
                                                setClientPopoverOpen(false);
                                            }}
                                            >
                                            <Check
                                                className={cn(
                                                "mr-2 h-4 w-4",
                                                client.id === field.value
                                                    ? "opacity-100"
                                                    : "opacity-0"
                                                )}
                                            />
                                            {client.name}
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

                    {selectedClientId && (
                        <div className="space-y-4 rounded-md border bg-muted/50 p-4">
                             <FormField
                                control={form.control}
                                name="client.code"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Code</FormLabel>
                                    <FormControl>
                                        <Input {...field} readOnly disabled />
                                    </FormControl>
                                    </FormItem>
                                )}
                                />
                             <FormField
                                control={form.control}
                                name="client.email"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Email</FormLabel>
                                    <FormControl>
                                        <Input {...field} readOnly disabled />
                                    </FormControl>
                                    </FormItem>
                                )}
                                />
                             <FormField
                                control={form.control}
                                name="client.phone"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Phone</FormLabel>
                                    <FormControl>
                                        <Input {...field} readOnly disabled />
                                    </FormControl>
                                    </FormItem>
                                )}
                                />
                            <FormField
                                control={form.control}
                                name="client.address"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Address</FormLabel>
                                    <FormControl>
                                        <Textarea {...field} readOnly disabled />
                                    </FormControl>
                                    </FormItem>
                                )}
                            />
                        </div>
                    )}
                </div>

                <Separator />
                
                <div className="space-y-4">
                     <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Report Title</FormLabel>
                            <FormControl>
                                <Input placeholder="e.g. Monthly Maintenance Report" {...field} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                     <FormField
                        control={form.control}
                        name="reportNumber"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Report Number (Optional)</FormLabel>
                            <FormControl>
                                <Input placeholder="e.g. REP-2024-001" {...field} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                    <FormField
                        control={form.control}
                        name="reportDate"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                            <FormLabel>Report Date</FormLabel>
                            <Popover>
                                <PopoverTrigger asChild>
                                <FormControl>
                                    <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-[240px] pl-3 text-left font-normal",
                                        !field.value && "text-muted-foreground"
                                    )}
                                    >
                                    {field.value ? (
                                        format(field.value, "PPP")
                                    ) : (
                                        <span>Pick a date</span>
                                    )}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                    </Button>
                                </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                    mode="single"
                                    selected={field.value}
                                    onSelect={field.onChange}
                                    disabled={(date) =>
                                        date > new Date() || date < new Date("1900-01-01")
                                    }
                                    initialFocus
                                />
                                </PopoverContent>
                            </Popover>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                    <Controller
                        control={form.control}
                        name="engineerIds"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Assigned Engineers</FormLabel>
                             <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        role="combobox"
                                        className="w-full justify-between"
                                    >
                                        {field.value?.length > 0
                                            ? `${field.value.length} engineer(s) selected`
                                            : "Select engineers..."}
                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                                    <Command>
                                        <CommandInput placeholder="Search engineers..." />
                                        <CommandList>
                                        <CommandEmpty>No engineers found.</CommandEmpty>
                                        <CommandGroup>
                                            {engineers.map((engineer) => {
                                                const isSelected = field.value.includes(engineer.id);
                                                return (
                                                    <CommandItem
                                                        key={engineer.id}
                                                        onSelect={() => {
                                                            const newSelection = isSelected
                                                                ? field.value.filter(id => id !== engineer.id)
                                                                : [...field.value, engineer.id];
                                                            field.onChange(newSelection);
                                                        }}
                                                    >
                                                        <Check
                                                            className={cn(
                                                                "mr-2 h-4 w-4",
                                                                isSelected ? "opacity-100" : "opacity-0"
                                                            )}
                                                        />
                                                        {engineer.firstName} {engineer.lastName}
                                                    </CommandItem>
                                                );
                                            })}
                                        </CommandGroup>
                                        </CommandList>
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

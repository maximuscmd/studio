
'use client';

import { useEffect, useState } from 'react';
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import { reportFormSchema, type Report, type ReportFormValues, type Client, type Engineer } from '@/lib/schema';
import { ArrowLeft, Home, CalendarIcon, ChevronsUpDown, Mail, Phone, MapPin, CheckIcon } from 'lucide-react';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';


export default function NewReportPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [reports, setReports] = useLocalStorage<Report[]>('reports', []);
  const [clients, setClients] = useLocalStorage<Client[]>('clients', []);
  const [engineers, setEngineers] = useLocalStorage<Engineer[]>('engineers', []);
  
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [clientPopoverOpen, setClientPopoverOpen] = useState(false);

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      reportNumber: '',
      title: '',
      clientId: '',
      engineerIds: [],
      reportDate: undefined,
      content: '',
    },
  });

  const selectedClientId = form.watch('clientId');

  useEffect(() => {
    if (selectedClientId) {
      const client = clients.find(c => c.id === selectedClientId);
      setSelectedClient(client || null);
    } else {
      setSelectedClient(null);
    }
  }, [selectedClientId, clients]);
  
  useEffect(() => {
    // Simulate loading data
    if (clients && engineers) {
      setLoading(false);
    }
  }, [clients, engineers]);


  const onSubmit = (data: ReportFormValues) => {
    try {
      const newReport: Report = {
        ...data,
        id: Date.now().toString(),
        reportDate: data.reportDate.toISOString(), // Store date as ISO string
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

  if (loading) {
    return (
       <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center gap-4 mb-8">
            <Skeleton className="h-10 w-10" />
            <Skeleton className="h-10 w-10" />
          <h1 className="font-headline text-3xl font-semibold tracking-tight">New Report</h1>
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
                <Skeleton className="h-10 w-full" />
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
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card>
            <CardHeader>
              <CardTitle>Report Details</CardTitle>
              <CardDescription>Fill in the details to create a new report.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              
              <div className="space-y-4 rounded-md border p-4">
                <h3 className="text-lg font-medium">Company Information</h3>
                  <FormField
                    control={form.control}
                    name="clientId"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Client Company</FormLabel>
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
                                  : "Select client"}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                            <Command>
                              <CommandInput placeholder="Search client..." />
                              <CommandList>
                                <CommandEmpty>No client found.</CommandEmpty>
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
                                      <CheckIcon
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


                  {selectedClient && (
                    <Card className="bg-muted/50">
                        <CardHeader>
                            <CardTitle className="text-base">{selectedClient.name}</CardTitle>
                            {selectedClient.code && <CardDescription>{selectedClient.code}</CardDescription>}
                        </CardHeader>
                        <CardContent className="text-sm text-muted-foreground space-y-2">
                             {selectedClient.email && (
                              <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> {selectedClient.email}</p>
                            )}
                            {selectedClient.phone && (
                              <p className="flex items-center gap-2"><Phone className="h-4 w-4" /> {selectedClient.phone}</p>
                            )}
                             {selectedClient.address && (
                              <p className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-1" /> {selectedClient.address}</p>
                            )}
                        </CardContent>
                    </Card>
                  )}
              </div>

              <div className="space-y-4 rounded-md border p-4">
                <h3 className="text-lg font-medium">Report Information</h3>
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Report Title</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Server Maintenance Report" {...field} />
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
                                "w-full pl-3 text-left font-normal",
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
                <FormField
                  control={form.control}
                  name="engineerIds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Assigned Engineers</FormLabel>
                       <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                className={cn(
                                  "w-full justify-between",
                                  !field.value?.length && "text-muted-foreground"
                                )}
                              >
                                {field.value?.length 
                                  ? `${field.value.length} engineer(s) selected`
                                  : "Select engineers"}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                            <div className="p-4">
                              {engineers.map((engineer) => (
                                <FormField
                                  key={engineer.id}
                                  control={form.control}
                                  name="engineerIds"
                                  render={({ field }) => {
                                    return (
                                      <FormItem
                                        key={engineer.id}
                                        className="flex flex-row items-start space-x-3 space-y-0"
                                      >
                                        <FormControl>
                                          <Checkbox
                                            checked={field.value?.includes(engineer.id)}
                                            onCheckedChange={(checked) => {
                                              return checked
                                                ? field.onChange([...(field.value || []), engineer.id])
                                                : field.onChange(
                                                    field.value?.filter(
                                                      (value) => value !== engineer.id
                                                    )
                                                  )
                                            }}
                                          />
                                        </FormControl>
                                        <FormLabel className="font-normal">
                                          {engineer.firstName} {engineer.lastName || ''}
                                        </FormLabel>
                                      </FormItem>
                                    )
                                  }}
                                />
                              ))}
                            </div>
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Report Content (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe the work done, findings, and recommendations..."
                          className="resize-y min-h-[150px]"
                          {...field}
                        />
                      </FormControl>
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

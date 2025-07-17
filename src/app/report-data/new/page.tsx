
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';

import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import { reportFormSchema, type Report, type Client, type Engineer } from '@/lib/schema';
import { ArrowLeft, Home, CalendarIcon, Check, ChevronsUpDown, X } from 'lucide-react';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

type ReportFormValues = z.infer<typeof reportFormSchema>;

export default function NewReportPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [reports, setReports] = useLocalStorage<Report[]>('reports', []);
  const [clients] = useLocalStorage<Client[]>('clients', []);
  const [engineers] = useLocalStorage<Engineer[]>('engineers', []);
  
  const [clientPopoverOpen, setClientPopoverOpen] = useState(false);
  const [engineerPopoverOpen, setEngineerPopoverOpen] = useState(false);

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      title: '',
      reportNumber: '',
      reportDate: new Date().toISOString(),
      clientId: '',
      engineerIds: [],
      content: '',
    },
  });
  
  const selectedClientId = form.watch('clientId');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  useEffect(() => {
    if (selectedClientId) {
      const client = clients.find(c => c.id === selectedClientId);
      setSelectedClient(client || null);
    } else {
      setSelectedClient(null);
    }
  }, [selectedClientId, clients]);


  const onSubmit = (data: ReportFormValues) => {
    try {
      const client = clients.find(c => c.id === data.clientId);
      if (!client) {
        toast({ title: 'Error', description: 'Selected client not found.', variant: 'destructive' });
        return;
      }

      const newReport: Report = {
        ...data,
        id: Date.now().toString(),
        client: client,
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
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Report Details</CardTitle>
              <CardDescription>Fill in the details to create a new report.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Report Title</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Weekly Maintenance Check" {...field} />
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
               </div>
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
                                "w-full justify-start text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {field.value ? (
                                format(new Date(field.value), "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value ? new Date(field.value) : undefined}
                            onSelect={(date) => field.onChange(date?.toISOString())}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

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
                                  aria-expanded={clientPopoverOpen}
                                  className={cn(
                                    "w-full justify-between",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value
                                    ? clients.find(
                                        (client) => client.id === field.value
                                      )?.name
                                    : "Select a client"}
                                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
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
                     {selectedClient && (
                      <Card className="bg-muted/50">
                          <CardHeader className="py-4">
                              <CardTitle className="text-base">{selectedClient.name}</CardTitle>
                          </CardHeader>
                          <CardContent className="text-sm text-muted-foreground pb-4">
                              {selectedClient.email && <p>Email: {selectedClient.email}</p>}
                              {selectedClient.phone && <p>Phone: {selectedClient.phone}</p>}
                              {selectedClient.address && <p>Address: {selectedClient.address}</p>}
                          </CardContent>
                      </Card>
                    )}
                </div>

                <div className="space-y-4 rounded-md border p-4">
                    <h3 className="text-lg font-medium">Assigned Engineers</h3>
                    <FormField
                      control={form.control}
                      name="engineerIds"
                      render={({ field }) => (
                        <FormItem>
                           <Popover open={engineerPopoverOpen} onOpenChange={setEngineerPopoverOpen}>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                role="combobox"
                                aria-expanded={engineerPopoverOpen}
                                className="w-full justify-between"
                              >
                                Select engineers...
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                              <Command>
                                <CommandInput placeholder="Search engineers..." />
                                 <CommandList>
                                  <CommandEmpty>No engineers found.</CommandEmpty>
                                  <CommandGroup>
                                    {engineers.map((engineer) => (
                                      <CommandItem
                                        key={engineer.id}
                                        onSelect={() => {
                                          const currentIds = field.value || [];
                                          const newIds = currentIds.includes(engineer.id)
                                            ? currentIds.filter((id) => id !== engineer.id)
                                            : [...currentIds, engineer.id];
                                          field.onChange(newIds);
                                        }}
                                      >
                                        <Check
                                          className={cn(
                                            "mr-2 h-4 w-4",
                                            field.value?.includes(engineer.id)
                                              ? "opacity-100"
                                              : "opacity-0"
                                          )}
                                        />
                                        {engineer.firstName} {engineer.lastName}
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                          <FormDescription>
                            Select one or more engineers for this report.
                          </FormDescription>
                           <div className="flex flex-wrap gap-2 pt-2">
                            {field.value?.map((id) => {
                                const engineer = engineers.find((e) => e.id === id);
                                return engineer ? (
                                    <Badge key={id} variant="secondary" className="flex items-center gap-1">
                                        {engineer.firstName} {engineer.lastName}
                                        <button
                                          type="button"
                                          onClick={() => field.onChange(field.value.filter((eid) => eid !== id))}
                                          className="rounded-full hover:bg-muted-foreground/20"
                                          aria-label={`Remove ${engineer.firstName}`}
                                        >
                                            <X className="h-3 w-3"/>
                                        </button>
                                    </Badge>
                                ) : null
                            })}
                           </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                </div>
                
                 <FormField
                    control={form.control}
                    name="content"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Report Content</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Describe the work performed, findings, and recommendations..."
                            className="resize-y min-h-[150px]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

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

    
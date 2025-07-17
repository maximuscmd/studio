
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import { reportFormSchema, type Report, type Client, type Engineer } from '@/lib/schema';
import { ArrowLeft, Home, CalendarIcon, Check, ChevronsUpDown, User, Mail, Phone, Briefcase } from 'lucide-react';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

type ReportFormValues = z.infer<typeof reportFormSchema>;

export default function NewReportPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [reports, setReports] = useLocalStorage<Report[]>('reports', []);
  const [clients] = useLocalStorage<Client[]>('clients', []);
  const [engineers] = useLocalStorage<Engineer[]>('engineers', []);

  const [clientOpen, setClientOpen] = useState(false);
  const [engineersOpen, setEngineersOpen] = useState(false);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      title: '',
      reportNumber: '',
      date: new Date(),
      clientId: '',
      engineerIds: [],
      content: '',
    },
  });

  const onSubmit = (data: ReportFormValues) => {
    try {
      const selectedClient = clients.find(c => c.id === data.clientId);
      const selectedEngineers = engineers.filter(e => data.engineerIds.includes(e.id));
      
      if (!selectedClient) {
        toast({ title: 'Error', description: 'Selected client not found.', variant: 'destructive' });
        return;
      }

      const newReport: Report = {
        ...data,
        id: Date.now().toString(),
        client: selectedClient,
        engineers: selectedEngineers,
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
  
  const selectedClient = useMemo(() => {
    const clientId = form.watch('clientId');
    return clients.find(c => c.id === clientId);
  }, [form, clients]);

  const selectedEngineers = useMemo(() => {
    const engineerIds = form.watch('engineerIds');
    return engineers.filter(e => engineerIds.includes(e.id));
  }, [form, engineers]);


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
              <CardDescription>Fill in the details below to create a new report.</CardDescription>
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
                        <Input placeholder="e.g. Weekly Progress Report" {...field} />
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
                  name="date"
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

                <div className="space-y-4 rounded-md border p-4">
                    <h3 className="text-lg font-medium">Client Company</h3>
                     <FormField
                        control={form.control}
                        name="clientId"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                            <FormLabel>Company Name</FormLabel>
                            <Popover open={clientOpen} onOpenChange={setClientOpen}>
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
                                        ? clients.find((c) => c.id === field.value)?.name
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
                                        {clients.map((c) => (
                                            <CommandItem
                                            value={c.name}
                                            key={c.id}
                                            onSelect={() => {
                                                form.setValue("clientId", c.id);
                                                setClientOpen(false);
                                            }}
                                            >
                                            <Check
                                                className={cn(
                                                "mr-2 h-4 w-4",
                                                c.id === field.value ? "opacity-100" : "opacity-0"
                                                )}
                                            />
                                            {c.name}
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
                            <CardContent className="pt-6 text-sm">
                                <p><strong>Email:</strong> {selectedClient.email || '-'}</p>
                                <p><strong>Phone:</strong> {selectedClient.phone || '-'}</p>
                                <p><strong>Address:</strong> {selectedClient.address || '-'}</p>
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
                            <FormLabel>Engineers</FormLabel>
                            <Popover open={engineersOpen} onOpenChange={setEngineersOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        role="combobox"
                                        aria-expanded={engineersOpen}
                                        className="w-full justify-between"
                                    >
                                        {field.value?.length > 0
                                            ? `${field.value.length} engineer(s) selected`
                                            : "Select engineer(s)..."}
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
                                                        value={`${engineer.firstName} ${engineer.lastName || ''}`}
                                                        onSelect={() => {
                                                            const currentIds = field.value || [];
                                                            const newIds = currentIds.includes(engineer.id)
                                                                ? currentIds.filter(id => id !== engineer.id)
                                                                : [...currentIds, engineer.id];
                                                            form.setValue("engineerIds", newIds, { shouldValidate: true });
                                                        }}
                                                    >
                                                        <Check
                                                            className={cn(
                                                                "mr-2 h-4 w-4",
                                                                field.value?.includes(engineer.id) ? "opacity-100" : "opacity-0"
                                                            )}
                                                        />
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
                    {selectedEngineers.length > 0 && (
                        <div className="space-y-2 pt-2">
                            {selectedEngineers.map(engineer => (
                                <Card key={engineer.id} className="bg-muted/50">
                                    <CardContent className="p-3 text-sm flex items-start gap-3">
                                        <User className="h-5 w-5 mt-0.5 text-muted-foreground" />
                                        <div className="flex-1">
                                            <p className="font-semibold">{engineer.firstName} {engineer.lastName || ''}</p>
                                            <div className="text-muted-foreground text-xs space-y-1 mt-1">
                                                 {engineer.specialization && <p className="flex items-center gap-1.5"><Briefcase className="h-3 w-3"/>{engineer.specialization}</p>}
                                                 {engineer.email && <p className="flex items-center gap-1.5"><Mail className="h-3 w-3"/>{engineer.email}</p>}
                                                 {engineer.phone && <p className="flex items-center gap-1.5"><Phone className="h-3 w-3"/>{engineer.phone}</p>}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                     )}
                </div>

                <FormField
                    control={form.control}
                    name="content"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Report Content</FormLabel>
                        <FormControl>
                            <Textarea
                            placeholder="Describe the activities, progress, and any issues..."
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

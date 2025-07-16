
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { reportFormSchema, type Report, type ReportFormValues, type Client, type Engineer } from '@/lib/schema';
import { ArrowLeft, Home, CalendarIcon, CheckIcon, ChevronsUpDown, Mail, Phone, MapPin, Building } from 'lucide-react';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';

export default function NewReportPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [reports, setReports] = useLocalStorage<Report[]>('reports', []);
  const [clients, setClients] = useLocalStorage<Client[]>('clients', []);
  const [engineers, setEngineers] = useLocalStorage<Engineer[]>('engineers', []);
  const [isClient, setIsClient] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);


  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      reportNumber: `REP-${Date.now()}`,
      title: '',
      clientId: undefined,
      engineerIds: [],
      reportDate: new Date(),
      content: '',
    },
  });
  
  const clientId = form.watch('clientId');

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (clientId) {
      const client = clients.find(c => c.id === clientId);
      setSelectedClient(client || null);
    } else {
      setSelectedClient(null);
    }
  }, [clientId, clients]);


  const onSubmit = (data: ReportFormValues) => {
    try {
      const newReport: Report = {
        ...data,
        reportDate: data.reportDate.toISOString(), // Store date as ISO string
        id: Date.now().toString(),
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
  
  const selectedEngineers = form.watch('engineerIds') || [];

  if (!isClient) {
    return (
        <main className="flex-1 p-6 md:p-8">
            <div className="flex items-center gap-4 mb-8">
                <h1 className="font-headline text-3xl font-semibold tracking-tight">Loading...</h1>
            </div>
            <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-1/2" />
                    <Skeleton className="h-4 w-3/4" />
                </CardHeader>
                <CardContent className="space-y-4 mt-6">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-20 w-full" />
                </CardContent>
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
                      <FormLabel>Report Number</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. REP-001" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

                <FormField
                  control={form.control}
                  name="clientId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Client</FormLabel>
                       <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a client" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {clients.map(client => (
                            <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {selectedClient && (
                  <div className="space-y-4 rounded-md border p-4">
                     <h3 className="text-lg font-medium flex items-center gap-2">
                        <Building className="h-5 w-5" />
                        Company Information
                    </h3>
                    <div className="text-sm text-muted-foreground space-y-2 ml-7">
                        {selectedClient.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> {selectedClient.email}</p>}
                        {selectedClient.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4" /> {selectedClient.phone}</p>}
                        {selectedClient.address && <p className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-1" /> {selectedClient.address}</p>}
                    </div>
                  </div>
                )}

                <FormField
                    control={form.control}
                    name="engineerIds"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Engineers</FormLabel>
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
                                    {selectedEngineers.length > 0
                                    ? `${selectedEngineers.length} engineer(s) selected`
                                    : "Select engineers"}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                                </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                <div className="p-2 max-h-60 overflow-y-auto">
                                {engineers.map((engineer) => (
                                    <div key={engineer.id} className="flex items-center space-x-2 p-2">
                                        <Checkbox
                                            id={`eng-${engineer.id}`}
                                            checked={field.value?.includes(engineer.id)}
                                            onCheckedChange={(checked) => {
                                                const currentIds = field.value || [];
                                                return checked
                                                ? field.onChange([...currentIds, engineer.id])
                                                : field.onChange(currentIds.filter((id) => id !== engineer.id));
                                            }}
                                        />
                                        <label htmlFor={`eng-${engineer.id}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                            {engineer.firstName} {engineer.lastName || ''}
                                        </label>
                                    </div>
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
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Report Content (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter the main content of the report..."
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

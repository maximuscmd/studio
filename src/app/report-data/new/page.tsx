
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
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
import { reportFormSchema, type Report, type Client, type Engineer, type ManualEngineer } from '@/lib/schema';
import { ArrowLeft, Home, CalendarIcon, Check, ChevronsUpDown } from 'lucide-react';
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
  
  const [isEngineerPopoverOpen, setIsEngineerPopoverOpen] = useState(false);
  const [isClientPopoverOpen, setIsClientPopoverOpen] = useState(false);

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      title: '',
      reportCode: '',
      machineName: '',
      date: new Date(),
      clientName: '',
      engineer: { firstName: '', lastName: '', specialization: '' },
      content: '',
      startTime: '',
      endTime: '',
      totalTime: '',
    },
  });

  const { watch, setValue } = form;
  const startTime = watch('startTime');
  const endTime = watch('endTime');

  useEffect(() => {
    if (startTime && endTime) {
      const start = new Date(`1970-01-01T${startTime}:00`);
      const end = new Date(`1970-01-01T${endTime}:00`);
      if (end > start) {
        const diffMs = end.getTime() - start.getTime();
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        setValue('totalTime', `${diffHours}h ${diffMins}m`);
      } else {
        setValue('totalTime', 'Invalid time range');
      }
    } else {
      setValue('totalTime', '');
    }
  }, [startTime, endTime, setValue]);


  const onSubmit = (data: ReportFormValues) => {
    try {
      const selectedClient = clients.find(c => c.name.toLowerCase() === data.clientName.toLowerCase());
      
      const newReport: Report = {
        id: Date.now().toString(),
        title: data.title,
        reportCode: `${selectedClient?.code || 'REP'}-${Date.now()}`,
        machineName: data.machineName,
        date: data.date,
        clientName: data.clientName,
        client: selectedClient,
        engineers: [data.engineer].filter(e => e.firstName),
        content: data.content,
        startTime: data.startTime,
        endTime: data.endTime,
        totalTime: data.totalTime,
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
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Report Details</CardTitle>
              <CardDescription>Fill in the details below to create a new report.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
               <div className="space-y-4 rounded-md border p-4">
                  <h3 className="text-lg font-medium">Client Company</h3>
                  <FormField
                    control={form.control}
                    name="clientName"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Company Name</FormLabel>
                        <Popover open={isClientPopoverOpen} onOpenChange={setIsClientPopoverOpen}>
                          <PopoverTrigger asChild>
                            <FormControl>
                                <div className="relative">
                                    <Input
                                        placeholder="Type or select a client"
                                        {...field}
                                        onChange={(e) => {
                                            const typedValue = e.target.value;
                                            field.onChange(typedValue);
                                            if (!isClientPopoverOpen) {
                                                setIsClientPopoverOpen(true);
                                            }
                                        }}
                                        className="pr-10"
                                    />
                                    <ChevronsUpDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 shrink-0 opacity-50" />
                                </div>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                            <Command>
                              <CommandInput placeholder="Search client..." />
                              <CommandList>
                                <CommandEmpty>No client found. You can add a new one.</CommandEmpty>
                                <CommandGroup>
                                  {clients.map((client) => (
                                    <CommandItem
                                      value={client.name}
                                      key={client.id}
                                      onSelect={(currentValue) => {
                                        field.onChange(currentValue === field.value ? "" : currentValue);
                                        setIsClientPopoverOpen(false);
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          client.name.toLowerCase() === field.value.toLowerCase() ? "opacity-100" : "opacity-0"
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
                </div>

                <div className="space-y-4 rounded-md border p-4">
                    <h3 className="text-lg font-medium">Engineer</h3>
                    <div className="space-y-4 rounded-md border p-4 relative">
                      <Controller
                        control={form.control}
                        name="engineer"
                        render={({ field: { onChange, value } }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>Engineer Name</FormLabel>
                            <Popover open={isEngineerPopoverOpen} onOpenChange={setIsEngineerPopoverOpen}>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <div className="relative">
                                    <Input
                                      placeholder="Type or select an engineer"
                                      value={value.firstName || ''}
                                      onChange={(e) => {
                                        const typedValue = e.target.value;
                                        const existingEngineer = engineers.find(eng => eng.firstName.toLowerCase() === typedValue.toLowerCase());
                                        if (existingEngineer) {
                                          onChange(existingEngineer);
                                        } else {
                                          onChange({ ...value, firstName: typedValue, lastName: '', specialization: '' });
                                        }
                                        if (!isEngineerPopoverOpen) {
                                          setIsEngineerPopoverOpen(true);
                                        }
                                      }}
                                      className="pr-10"
                                    />
                                    <ChevronsUpDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 shrink-0 opacity-50" />
                                  </div>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                <Command>
                                  <CommandInput placeholder="Search engineer..." />
                                  <CommandList>
                                    <CommandEmpty>No engineer found. You can add a new one.</CommandEmpty>
                                    <CommandGroup>
                                      {engineers.map((engineer) => (
                                        <CommandItem
                                          value={`${engineer.firstName} ${engineer.lastName || ''}`}
                                          key={engineer.id}
                                          onSelect={() => {
                                            onChange(engineer);
                                            setIsEngineerPopoverOpen(false);
                                          }}
                                        >
                                          <Check
                                            className={cn(
                                              "mr-2 h-4 w-4",
                                              (value as Engineer).id === engineer.id ? "opacity-100" : "opacity-0"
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
                      
                      {(form.watch('engineer.lastName') || form.watch('engineer.specialization')) && (
                          <div className="text-sm text-muted-foreground pl-1 space-y-1">
                              {form.watch('engineer.lastName') && <p><strong>Last Name:</strong> {form.watch('engineer.lastName')}</p>}
                              {form.watch('engineer.specialization') && <p><strong>Specialization:</strong> {form.watch('engineer.specialization')}</p>}
                          </div>
                      )}
                    </div>
                </div>

                <div className="space-y-4 rounded-md border p-4">
                  <h3 className="text-lg font-medium">Work Report</h3>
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
                      name="machineName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Machine Name (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. CNC Machine XYZ-123" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                    
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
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
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="startTime"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Start Time</FormLabel>
                            <FormControl>
                              <Input type="time" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="endTime"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End Time</FormLabel>
                            <FormControl>
                              <Input type="time" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="totalTime"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Total Time</FormLabel>
                            <FormControl>
                               <Input readOnly {...field} className="bg-muted" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>


                    <FormField
                        control={form.control}
                        name="content"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Activity/Work Description</FormLabel>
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

    
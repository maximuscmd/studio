
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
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
import { ArrowLeft, Home, CalendarIcon, Check, ChevronsUpDown, PlusCircle, Trash2 } from 'lucide-react';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Separator } from '@/components/ui/separator';

type ReportFormValues = z.infer<typeof reportFormSchema>;

export default function NewReportPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [reports, setReports] = useLocalStorage<Report[]>('reports', []);
  const [clients] = useLocalStorage<Client[]>('clients', []);
  const [engineers] = useLocalStorage<Engineer[]>('engineers', []);
  
  const [clientOpen, setClientOpen] = useState(false);
  const [openEngineerPopovers, setOpenEngineerPopovers] = useState<boolean[]>([]);

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      title: '',
      reportNumber: '',
      date: new Date(),
      clientName: '',
      engineers: [{ firstName: '', lastName: '', specialization: '' }],
      content: '',
    },
  });
  
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "engineers",
  });
  
  useEffect(() => {
    setOpenEngineerPopovers(new Array(fields.length).fill(false));
  }, [fields.length]);

  const toggleEngineerPopover = (index: number) => {
    setOpenEngineerPopovers(prev => {
        const newState = [...prev];
        newState[index] = !newState[index];
        return newState;
    });
  };

  const onSubmit = (data: ReportFormValues) => {
    try {
      // Find client object if a client was selected from the list
      const selectedClient = data.clientName ? clients.find(c => c.name.toLowerCase() === data.clientName.toLowerCase()) : undefined;

      // Filter out empty engineers before saving
      const filledEngineers = data.engineers.filter(e => e.firstName);

      const newReport: Report = {
        id: Date.now().toString(),
        title: data.title,
        reportNumber: data.reportNumber,
        date: data.date,
        clientName: data.clientName,
        client: selectedClient, // Will be undefined if manually entered
        engineers: filledEngineers,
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
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
    }
  };
  
  const selectedClient = useMemo(() => {
    const clientName = form.watch('clientName');
    if (!clientName) return null;
    return clients.find(c => c.name.toLowerCase() === clientName.toLowerCase()) || null;
  }, [form, clients]);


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
                        name="clientName"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                            <FormLabel>Company Name</FormLabel>
                            <Popover open={clientOpen} onOpenChange={setClientOpen}>
                                <PopoverTrigger asChild>
                                  <FormControl>
                                    <div className="relative">
                                       <Input
                                        placeholder="Type or select a client"
                                        {...field}
                                        onChange={(e) => {
                                          field.onChange(e.target.value);
                                          if (!clientOpen) setClientOpen(true);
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
                                        {clients.map((c) => (
                                            <CommandItem
                                            value={c.name}
                                            key={c.id}
                                            onSelect={(currentValue) => {
                                                form.setValue("clientName", currentValue === field.value ? "" : c.name);
                                                setClientOpen(false);
                                            }}
                                            >
                                            <Check
                                                className={cn(
                                                "mr-2 h-4 w-4",
                                                c.name.toLowerCase() === field.value?.toLowerCase() ? "opacity-100" : "opacity-0"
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
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-medium">Assigned Engineers</h3>
                      <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => append({ firstName: '', lastName: '', specialization: '' })}
                        >
                          <PlusCircle className="mr-2 h-4 w-4" />
                          Add Engineer
                        </Button>
                    </div>

                    {fields.map((field, index) => (
                      <div key={field.id} className="space-y-4 rounded-md border p-4 relative">
                        <div className="absolute top-2 right-2 flex gap-1">
                          {fields.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="text-muted-foreground hover:text-destructive"
                              onClick={() => remove(index)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                        
                        <Controller
                          control={form.control}
                          name={`engineers.${index}`}
                          render={({ field: { onChange, value } }) => (
                            <FormItem className="flex flex-col">
                              <FormLabel>Engineer Name</FormLabel>
                              <Popover open={openEngineerPopovers[index]} onOpenChange={() => toggleEngineerPopover(index)}>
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
                                          if (!openEngineerPopovers[index]) {
                                            toggleEngineerPopover(index);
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
                                              toggleEngineerPopover(index);
                                            }}
                                          >
                                            <Check
                                              className={cn(
                                                "mr-2 h-4 w-4",
                                                engineer.id === (value as Engineer).id ? "opacity-100" : "opacity-0"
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
                        
                        {(form.watch(`engineers.${index}.lastName`) || form.watch(`engineers.${index}.specialization`)) && (
                            <div className="text-sm text-muted-foreground pl-1 space-y-1">
                                {form.watch(`engineers.${index}.lastName`) && <p><strong>Last Name:</strong> {form.watch(`engineers.${index}.lastName`)}</p>}
                                {form.watch(`engineers.${index}.specialization`) && <p><strong>Specialization:</strong> {form.watch(`engineers.${index}.specialization`)}</p>}
                            </div>
                        )}
                         {index < fields.length - 1 && <Separator className="my-4"/>}
                      </div>
                    ))}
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

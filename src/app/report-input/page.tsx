
'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';

import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import { activityReportSchema, type ActivityReport, type Client, type Engineer } from '@/lib/schema';
import { ArrowLeft, Home, CalendarIcon, Check, ChevronsUpDown, Clock, Paperclip, X } from 'lucide-react';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { cn } from '@/lib/utils';
import SignaturePad, { type SignaturePadRef } from '@/components/signature-pad';
import { TimePicker } from '@/components/ui/time-picker';


type ActivityReportFormValues = z.infer<typeof activityReportSchema>;

export default function ReportInputPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [reports, setReports] = useLocalStorage<ActivityReport[]>('activity-reports', []);
  const [clients] = useLocalStorage<Client[]>('clients', []);
  const [engineers] = useLocalStorage<Engineer[]>('engineers', []);
  
  const [clientPopoverOpen, setClientPopoverOpen] = useState(false);
  const [employeePopoverOpen, setEmployeePopoverOpen] = useState(false);
  const [totalTime, setTotalTime] = useState<string | null>(null);

  const signatureRef = useRef<SignaturePadRef>(null);

  const form = useForm<ActivityReportFormValues>({
    resolver: zodResolver(activityReportSchema),
    defaultValues: {
      reportCode: `REP-${uuidv4().slice(0, 8).toUpperCase()}`,
      projectName: '',
      clientId: '',
      employeeId: '',
      date: new Date(),
      activity: '',
      notes: '',
      signature: '',
      attachments: [],
    },
  });

  const startTime = form.watch('startTime');
  const endTime = form.watch('endTime');

  useEffect(() => {
    if (startTime && endTime) {
      const start = new Date(startTime);
      const end = new Date(endTime);
      if (end > start) {
        const diffMs = end.getTime() - start.getTime();
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        setTotalTime(`${diffHours}h ${diffMins}m`);
      } else {
        setTotalTime('Invalid time range');
      }
    } else {
      setTotalTime(null);
    }
  }, [startTime, endTime]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const currentAttachments = form.getValues('attachments') || [];
      const newAttachments = Array.from(files).map(file => ({
        name: file.name,
        type: file.type,
        size: file.size,
      }));
      form.setValue('attachments', [...currentAttachments, ...newAttachments]);
    }
  };

  const removeAttachment = (index: number) => {
    const currentAttachments = form.getValues('attachments') || [];
    const newAttachments = currentAttachments.filter((_, i) => i !== index);
    form.setValue('attachments', newAttachments);
  };

  const onSubmit = (data: ActivityReportFormValues) => {
    if (signatureRef.current?.isPadEmpty()) {
      form.setError('signature', { type: 'manual', message: 'Signature is required.' });
      return;
    }

    const signatureData = signatureRef.current.getSignatureData();
    const finalData: ActivityReport = {
      ...data,
      signature: signatureData,
      id: uuidv4(),
    };
    
    setReports([...reports, finalData]);
    toast({
      title: 'Report Submitted',
      description: `Report for ${data.projectName} has been successfully submitted.`,
    });
    router.push('/'); 
  };

  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="outline" size="icon" asChild>
          <Link href="/">
            <Home className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="font-headline text-3xl font-semibold tracking-tight">Data Input Laporan</h1>
      </div>
       <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Rincian Aktivitas</CardTitle>
              <CardDescription>Isi detail aktivitas proyek di bawah ini.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                    control={form.control}
                    name="reportCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Report Code</FormLabel>
                        <FormControl>
                          <Input {...field} readOnly className="bg-muted" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Date</FormLabel>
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
                                {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
              </div>

               <FormField
                    control={form.control}
                    name="projectName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Annual Server Maintenance" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <FormField
                    control={form.control}
                    name="clientId"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Client Name</FormLabel>
                        <Popover open={clientPopoverOpen} onOpenChange={setClientPopoverOpen}>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                className={cn("w-full justify-between", !field.value && "text-muted-foreground")}
                              >
                                {field.value ? clients.find((c) => c.id === field.value)?.name : "Select client"}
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
                                      <Check className={cn("mr-2 h-4 w-4", client.id === field.value ? "opacity-100" : "opacity-0")}/>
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
                   <FormField
                    control={form.control}
                    name="employeeId"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Employee Name</FormLabel>
                        <Popover open={employeePopoverOpen} onOpenChange={setEmployeePopoverOpen}>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                className={cn("w-full justify-between", !field.value && "text-muted-foreground")}
                              >
                                {field.value ? engineers.find((e) => e.id === field.value)?.firstName : "Select employee"}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                             <Command>
                              <CommandInput placeholder="Search employee..." />
                              <CommandList>
                                <CommandEmpty>No employee found.</CommandEmpty>
                                <CommandGroup>
                                  {engineers.map((engineer) => (
                                    <CommandItem
                                      value={engineer.firstName}
                                      key={engineer.id}
                                      onSelect={() => {
                                        form.setValue("employeeId", engineer.id);
                                        setEmployeePopoverOpen(false);
                                      }}
                                    >
                                      <Check className={cn("mr-2 h-4 w-4", engineer.id === field.value ? "opacity-100" : "opacity-0")}/>
                                      {engineer.firstName} {engineer.lastName}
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

               <FormField
                  control={form.control}
                  name="activity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Activity</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Describe the main activity performed..." className="resize-y" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                   <FormField
                      control={form.control}
                      name="startTime"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Start Time</FormLabel>
                          <FormControl>
                            <TimePicker date={field.value} setDate={field.onChange} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="endTime"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>End Time</FormLabel>
                          <FormControl>
                             <TimePicker date={field.value} setDate={field.onChange} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex flex-col space-y-2">
                        <FormLabel>Total Time</FormLabel>
                        <div className="flex items-center justify-center h-10 w-full rounded-md border border-input bg-muted px-3 py-2 text-sm">
                           {totalTime || <span className="text-muted-foreground">--:--</span>}
                        </div>
                    </div>
                </div>

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Add any additional notes here..." className="resize-y" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              
              <FormField
                control={form.control}
                name="signature"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Signature</FormLabel>
                    <FormControl>
                      <SignaturePad ref={signatureRef} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormItem>
                <FormLabel>Attachments</FormLabel>
                <FormControl>
                    <div className="flex items-center justify-center w-full">
                        <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-muted hover:bg-muted/80">
                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <Paperclip className="w-8 h-8 mb-4 text-muted-foreground" />
                                <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                                <p className="text-xs text-muted-foreground">Images or Documents (PDF, DOCX)</p>
                            </div>
                            <input id="dropzone-file" type="file" className="hidden" multiple onChange={handleFileUpload} />
                        </label>
                    </div>
                </FormControl>
                 <div className="mt-4 space-y-2">
                    {form.watch('attachments')?.map((file, index) => (
                        <div key={index} className="flex items-center justify-between p-2 rounded-md border">
                            <div className="flex items-center gap-2">
                               <Paperclip className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm">{file.name}</span>
                                <span className="text-xs text-muted-foreground">({(file.size / 1024).toFixed(2)} KB)</span>
                            </div>
                            <Button type="button" variant="ghost" size="icon" onClick={() => removeAttachment(index)}>
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                 </div>
                <FormMessage />
              </FormItem>

            </CardContent>
            <CardFooter className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => router.push('/')}>
                    Cancel
                </Button>
                <Button type="submit">Submit Report</Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </main>
  );
}

    
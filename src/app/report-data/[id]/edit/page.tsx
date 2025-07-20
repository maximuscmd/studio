
'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useForm, Controller, useFieldArray, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import { reportFormSchema, type Attachment, type ManualEngineer, type ReportFormData, type Client, type ContactPerson } from '@/lib/schema';
import { ArrowLeft, CalendarIcon, Check, ChevronsUpDown, PlusCircle, Trash2, Paperclip, Loader2, Eye, Edit } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { AttachmentPreview } from '@/components/attachment-preview';
import { useClients } from '@/contexts/client-context';
import { useEngineers } from '@/contexts/engineer-context';
import { useReports } from '@/contexts/report-context';
import { SignatureDialog } from '@/components/signature-dialog';

type ReportFormValues = z.infer<typeof reportFormSchema>;

const defaultActivityEntry = {
    content: '',
    startTime: '',
    endTime: '',
    totalTime: '',
    attachments: [],
};

const defaultWorkEntry = {
    date: new Date(),
    machineName: '',
    engineer: { firstName: '', lastName: '', specialization: '' },
    activities: [defaultActivityEntry],
};

const defaultApprovalEntry = {
    signature: '',
    name: '',
    position: '',
};

const TimeCalculator = ({ control, workIndex, activityIndex }: { control: any, workIndex: number, activityIndex: number }) => {
    const { setValue } = useFormContext();
    const startTime = useWatch({ control, name: `works.${workIndex}.activities.${activityIndex}.startTime`});
    const endTime = useWatch({ control, name: `works.${workIndex}.activities.${activityIndex}.endTime`});

    useEffect(() => {
        if (startTime && endTime) {
            const start = new Date(`1970-01-01T${startTime}:00`);
            const end = new Date(`1970-01-01T${endTime}:00`);
            if (end > start) {
                const diffMs = end.getTime() - start.getTime();
                const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
                const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
                setValue(`works.${workIndex}.activities.${activityIndex}.totalTime`, `${diffHours}h ${diffMins}m`);
            } else {
                setValue(`works.${workIndex}.activities.${activityIndex}.totalTime`, 'Invalid time');
            }
        } else {
             setValue(`works.${workIndex}.activities.${activityIndex}.totalTime`, '');
        }
    }, [startTime, endTime, setValue, workIndex, activityIndex]);

    return null;
}

export default function EditReportPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const { clients } = useClients();
  const { engineers } = useEngineers();
  const { reports, loading: reportsLoading, updateReport } = useReports();
  
  const [report, setReport] = useState<ReportFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attachmentProcessing, setAttachmentProcessing] = useState<{ [key: string]: boolean }>({});
  const reportId = Array.isArray(params.id) ? params.id[0] : params.id;
  const [signatureDialog, setSignatureDialog] = useState<{ open: boolean, type: 'engineer' | 'client', index?: number }>({ open: false, type: 'engineer' });
  
  const [openPopovers, setOpenPopovers] = useState<{ client: boolean; engineer: { [key: number]: boolean }, approval: { [key: number]: boolean } }>({
    client: false,
    engineer: {},
    approval: {},
  });
  
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  const attachmentInputsRef = useRef<{ [key: string]: HTMLInputElement | null }>({});

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      title: '',
      reportCode: '',
      date: new Date(),
      clientName: '',
      works: [],
      signature: '',
      approvals: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "works",
  });
  
  const { fields: approvalFields, append: appendApproval, remove: removeApproval } = useFieldArray({
    control: form.control,
    name: "approvals",
  });

  const { watch, setValue, getValues, control } = form;
  const clientName = watch('clientName');
  const firstEngineer = watch('works.0.engineer');
  const signatureValue = watch('signature');
  const approvalsValue = watch('approvals');
  
  useEffect(() => {
    const client = clients.find(c => c.name.toLowerCase() === (clientName || '').toLowerCase());
    setSelectedClient(client || null);
  }, [clientName, clients, setValue]);

  useEffect(() => {
    if (reportsLoading) {
        setLoading(true);
        return;
    }
    const foundReport = reports.find(r => r.id === reportId);
    if (foundReport) {
      setReport(foundReport);
      const reportDate = foundReport.date instanceof Date ? foundReport.date : new Date(foundReport.date);
      const sanitizedReport = {
          title: foundReport.title || '',
          reportCode: foundReport.reportCode || '',
          date: reportDate,
          clientName: foundReport.clientName || '',
          signature: foundReport.signature || '',
          approvals: (foundReport.approvals && foundReport.approvals.length > 0)
            ? foundReport.approvals.map(a => ({
                signature: a.signature || '',
                name: a.name || '',
                position: a.position || '',
            }))
            : [],
          works: (foundReport.works && foundReport.works.length > 0) 
          ? foundReport.works.map(w => ({
              date: w.date instanceof Date ? w.date : new Date(w.date),
              machineName: w.machineName || '',
              engineer: {
                firstName: w.engineer?.firstName || '',
                lastName: w.engineer?.lastName || '',
                specialization: w.engineer?.specialization || '',
              },
              activities: w.activities?.map(act => ({
                  content: act.content || '',
                  startTime: act.startTime || '',
                  endTime: act.endTime || '',
                  totalTime: act.totalTime || '',
                  attachments: act.attachments?.map(att => ({ 
                    name: att.name || '',
                    type: att.type || '',
                    url: att.url || '',
                    comment: att.comment || '' 
                  })) || [],
              })) || [defaultActivityEntry],
            }))
          : [defaultWorkEntry],
      };
      form.reset(sanitizedReport);
    }
    setLoading(false);
  }, [reportId, reports, form, reportsLoading]);
  
  const fileToDataUri = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = document.createElement('img');
            img.src = event.target?.result as string;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 1024;
                const MAX_HEIGHT = 1024;
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
                    }
                } else {
                    if (height > MAX_HEIGHT) {
                        width *= MAX_HEIGHT / height;
                        height = MAX_HEIGHT;
                    }
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    return reject(new Error('Could not get canvas context'));
                }
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', 0.8));
            };
            img.onerror = reject;
        };
        reader.onerror = reject;
    });
  };

   const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, workIndex: number, activityIndex: number) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const key = `${workIndex}-${activityIndex}`;
    setAttachmentProcessing(prev => ({ ...prev, [key]: true }));
  
    try {
      const currentAttachments = getValues(`works.${workIndex}.activities.${activityIndex}.attachments`) || [];
      let updatedAttachments = [...currentAttachments];

      for (const file of Array.from(files)) {
        let dataUrl: string;
        if (file.type.startsWith('image/')) {
          dataUrl = await compressImage(file);
        } else {
          dataUrl = await fileToDataUri(file);
        }
        const newAttachment: Attachment = {
          name: file.name,
          type: file.type,
          url: dataUrl,
          comment: '',
        };
  
        updatedAttachments.push(newAttachment);
      }
      setValue(`works.${workIndex}.activities.${activityIndex}.attachments`, updatedAttachments, { shouldValidate: true, shouldDirty: true });

    } catch (error) {
      console.error("Error processing file: ", error);
      toast({
        title: "Attachment Error",
        description: "Failed to process one or more files.",
        variant: "destructive"
      });
    } finally {
      setAttachmentProcessing(prev => ({ ...prev, [key]: false }));
      if (e.target) e.target.value = '';
    }
  };
  
  const onSubmit = async (data: ReportFormValues) => {
    if (!reportId) return;
    setIsSubmitting(true);
    try {
      const clientForReport = clients.find(c => c.name.toLowerCase() === data.clientName.toLowerCase());
      
      const updatedReportData: ReportFormData = {
        ...data,
        client: clientForReport ? {
          id: clientForReport.id,
          name: clientForReport.name,
          code: clientForReport.code,
          email: clientForReport.email,
          phone: clientForReport.phone,
          address: clientForReport.address,
        } : { name: data.clientName },
      };

      await updateReport(reportId, updatedReportData);

      toast({
        title: 'Report Updated',
        description: `Report for "${data.clientName}" has been successfully updated.`,
        action: (
           <Button variant="outline" size="sm" asChild>
              <Link href="/report-data"><Eye className="mr-2 h-4 w-4" />View List</Link>
           </Button>
        ),
      });
    } catch (error) {
       toast({
        title: 'Error Updating Report',
        description: 'An unexpected error occurred while updating the report.',
        variant: 'destructive',
      });
       console.error("Error updating document: ", error);
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleSignatureSave = (newSignature: string) => {
    if (signatureDialog.type === 'engineer') {
      setValue('signature', newSignature, { shouldValidate: true, shouldDirty: true });
    } else if (signatureDialog.type === 'client' && signatureDialog.index !== undefined) {
      setValue(`approvals.${signatureDialog.index}.signature`, newSignature, { shouldValidate: true, shouldDirty: true });
    }
    setSignatureDialog({ open: false, type: 'engineer' });
  };

  if (loading || !report) {
    return (
      <main className="flex-1 p-6 md:p-8">
        <Skeleton className="h-8 w-1/3 mb-8" />
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
          </CardHeader>
          <CardContent className="space-y-4 mt-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" />
          </CardContent>
          <CardFooter className="flex justify-end gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-32" />
          </CardFooter>
        </Card>
      </main>
    );
  }

  return (
    <>
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center gap-4 mb-8">
         <Button variant="outline" size="icon" asChild>
          <Link href="/report-data">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Link>
        </Button>
        <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Edit Report</h1>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Report Details</CardTitle>
              <CardDescription>Update the details of your report below.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4 rounded-md border p-4">
                  <h3 className="text-lg font-medium">Client Company</h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <FormField
                      control={form.control}
                      name="clientName"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Company Name</FormLabel>
                           <Popover open={openPopovers.client} onOpenChange={(isOpen) => setOpenPopovers(prev => ({...prev, client: isOpen}))}>
                            <PopoverTrigger asChild>
                              <FormControl>
                                  <div className="relative">
                                      <Input
                                          placeholder="Type or select a client"
                                          {...field}
                                          value={field.value || ''}
                                          onChange={(e) => {
                                              const typedValue = e.target.value;
                                              field.onChange(typedValue);
                                              if (!openPopovers.client) {
                                                   setOpenPopovers(prev => ({...prev, client: true}));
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
                                        onSelect={() => {
                                          form.setValue('clientName', client.name);
                                          setOpenPopovers(prev => ({...prev, client: false}));
                                        }}
                                      >
                                        <Check
                                          className={cn(
                                            "mr-2 h-4 w-4",
                                            client.name.toLowerCase() === (form.getValues('clientName') || '').toLowerCase() ? "opacity-100" : "opacity-0"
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
                     <FormField
                      control={form.control}
                      name="reportCode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Report Code</FormLabel>
                          <FormControl>
                            <Input readOnly className="bg-muted" {...field} value={field.value || ''} />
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
                                      format(new Date(field.value), "PPP")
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
                                  selected={field.value ? new Date(field.value) : undefined}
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
                        name="title"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Report Title</FormLabel>
                            <FormControl>
                            <Input placeholder="e.g. Weekly Progress Report" {...field} value={field.value || ''}/>
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                   </div>
                </div>
                <div className="space-y-4 rounded-md border p-4">
                  <div className="flex justify-between items-center mb-4">
                     <h3 className="text-lg font-medium">Work Entry</h3>
                     <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => append({ ...defaultWorkEntry, date: getValues('date') })}
                      >
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Work Entry
                      </Button>
                  </div>
                   {fields.map((workField, workIndex) => {
                       const { fields: activityFields, append: appendActivity, remove: removeActivity } = useFieldArray({
                          control,
                          name: `works.${workIndex}.activities`
                      });

                      return (
                        <div key={workField.id} className="space-y-6 rounded-md border p-4 relative">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                                onClick={() => remove(workIndex)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                 <FormField
                                    control={form.control}
                                    name={`works.${workIndex}.date`}
                                    render={({ field }) => (
                                      <FormItem className="flex flex-col">
                                        <FormLabel>Work Date</FormLabel>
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
                                                  format(new Date(field.value), "PPP")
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
                                              selected={field.value ? new Date(field.value) : undefined}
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
                                    name={`works.${workIndex}.machineName`}
                                    render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Machine Name (Optional)</FormLabel>
                                        <FormControl>
                                        <Input placeholder="e.g. CNC Machine XYZ-123" {...field} value={field.value || ''} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                    )}
                                />
                            </div>

                             <div className="space-y-4 rounded-md border p-4 relative">
                                <h3 className="text-lg font-medium">Engineer</h3>
                                <Controller
                                control={form.control}
                                name={`works.${workIndex}.engineer`}
                                render={({ field: { onChange, value } }) => (
                                    <FormItem className="flex flex-col">
                                    <FormLabel>Engineer Name</FormLabel>
                                     <Popover open={openPopovers.engineer[workIndex]} onOpenChange={(isOpen) => setOpenPopovers(prev => ({...prev, engineer: {...prev.engineer, [workIndex]: isOpen}}))}>
                                        <PopoverTrigger asChild>
                                        <FormControl>
                                            <div className="relative">
                                            <Input
                                                placeholder="Type or select an engineer"
                                                value={value?.firstName || ''}
                                                onChange={(e) => {
                                                    const typedValue = e.target.value;
                                                    const currentEngineer = getValues(`works.${workIndex}.engineer`);
                                                    onChange({ ...currentEngineer, firstName: typedValue });
                                                    if (!openPopovers.engineer[workIndex]) {
                                                        setOpenPopovers(prev => ({...prev, engineer: {...prev.engineer, [workIndex]: true}}));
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
                                                    value={`${engineer.firstName} ${engineer.lastName || ''} - ${engineer.specialization || 'No Specialization'}`}
                                                    key={engineer.id}
                                                    onSelect={() => {
                                                        const newEngineerValue: ManualEngineer = {
                                                          firstName: engineer.firstName,
                                                          lastName: engineer.lastName || '',
                                                          specialization: engineer.specialization || '',
                                                        };
                                                        onChange(newEngineerValue);
                                                        setOpenPopovers(prev => ({...prev, engineer: {...prev.engineer, [workIndex]: false}}));
                                                    }}
                                                >
                                                    <Check
                                                    className={cn(
                                                        "mr-2 h-4 w-4",
                                                         value?.firstName === engineer.firstName && value?.lastName === engineer.lastName ? "opacity-100" : "opacity-0"
                                                    )}
                                                    />
                                                    <div className="flex flex-col">
                                                      <span>{`${engineer.firstName} ${engineer.lastName || ''}`}</span>
                                                      {engineer.specialization && (
                                                        <span className="text-xs text-muted-foreground">
                                                          {engineer.specialization}
                                                        </span>
                                                      )}
                                                    </div>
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
                                  name={`works.${workIndex}.engineer.specialization`}
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Occupation/Position</FormLabel>
                                      <FormControl>
                                        <Input placeholder="e.g. Lead Technician" {...field} value={field.value || ''}/>
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                            </div>

                             <div className="space-y-4 rounded-md border p-4">
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-lg font-medium">Activities</h3>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => appendActivity(defaultActivityEntry)}
                                    >
                                        <PlusCircle className="mr-2 h-4 w-4" />
                                        Add Activity
                                    </Button>
                                </div>
                                {activityFields.map((activityField, activityIndex) => (
                                    <div key={activityField.id} className="space-y-4 rounded-md border p-4 relative">
                                        <TimeCalculator control={control} workIndex={workIndex} activityIndex={activityIndex} />
                                        {activityFields.length > 1 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                                                onClick={() => removeActivity(activityIndex)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        )}
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                            <FormField
                                                control={form.control}
                                                name={`works.${workIndex}.activities.${activityIndex}.startTime`}
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Start Time</FormLabel>
                                                        <FormControl>
                                                            <Input type="time" {...field} value={field.value || ''} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={form.control}
                                                name={`works.${workIndex}.activities.${activityIndex}.endTime`}
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>End Time</FormLabel>
                                                        <FormControl>
                                                            <Input type="time" {...field} value={field.value || ''} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={form.control}
                                                name={`works.${workIndex}.activities.${activityIndex}.totalTime`}
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Total Time</FormLabel>
                                                        <FormControl>
                                                            <Input readOnly {...field} className="bg-muted" value={field.value || ''} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>
                                         <FormField
                                            control={form.control}
                                            name={`works.${workIndex}.activities.${activityIndex}.content`}
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Activity</FormLabel>
                                                    <FormControl>
                                                        <Textarea
                                                            placeholder="Describe the activities, progress, and any issues..."
                                                            className="resize-y min-h-[150px]"
                                                            {...field}
                                                            value={field.value || ''}
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <div className="space-y-2">
                                           <FormLabel>Attachments</FormLabel>
                                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                                                {watch(`works.${workIndex}.activities.${activityIndex}.attachments`)?.map((att, attIndex) => (
                                                     <AttachmentPreview
                                                        key={`${activityField.id}-${attIndex}`}
                                                        attachment={att}
                                                        onRemove={() => {
                                                            const currentAttachments = getValues(`works.${workIndex}.activities.${activityIndex}.attachments`) || [];
                                                            const updatedAttachments = [...currentAttachments];
                                                            updatedAttachments.splice(attIndex, 1);
                                                            setValue(`works.${workIndex}.activities.${activityIndex}.attachments`, updatedAttachments);
                                                        }}
                                                        control={control}
                                                        fieldName={`works.${workIndex}.activities.${activityIndex}.attachments.${attIndex}.comment`}
                                                    />
                                                ))}
                                            </div>
                                            <Input
                                                ref={(el) => (attachmentInputsRef.current[`${workIndex}-${activityIndex}`] = el)}
                                                type="file"
                                                className="hidden"
                                                multiple
                                                accept="image/*,application/pdf"
                                                onChange={(e) => handleFileChange(e, workIndex, activityIndex)}
                                            />
                                            <Button type="button" variant="outline" size="sm" onClick={() => attachmentInputsRef.current[`${workIndex}-${activityIndex}`]?.click()} disabled={attachmentProcessing[`${workIndex}-${activityIndex}`]}>
                                                {attachmentProcessing[`${workIndex}-${activityIndex}`] ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Paperclip className="mr-2 h-4 w-4" />}
                                                {attachmentProcessing[`${workIndex}-${activityIndex}`] ? 'Processing...' : 'Add Attachment'}
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            {workIndex < fields.length - 1 && <Separator className="my-6"/>}
                        </div>
                      )
                   })}
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4 rounded-md border p-4">
                        <div className="flex justify-between items-center">
                            <FormLabel>Engineer Signature</FormLabel>
                            <Button type="button" variant="outline" size="sm" onClick={() => setSignatureDialog({open: true, type: 'engineer'})}>
                                <Edit className="mr-2 h-4 w-4" />
                                {signatureValue ? 'Edit Signature' : 'Add Signature'}
                            </Button>
                        </div>
                        <div className="relative w-full min-h-40 bg-muted rounded-md flex items-center justify-center">
                            {signatureValue ? (
                            <Image src={signatureValue} alt="Signature Preview" fill style={{ objectFit: 'contain' }} className="p-2"/>
                            ) : (
                            <span className="text-sm text-muted-foreground">No signature provided</span>
                            )}
                        </div>
                      {firstEngineer?.firstName && (
                        <div className="pt-2">
                            <p className="font-medium leading-none">
                                {(firstEngineer.firstName + ' ' + (firstEngineer.lastName || '')).trim()}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {(firstEngineer.specialization || 'Engineer').trim()}
                            </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-4 rounded-md border p-4">
                        <div className="flex justify-between items-center mb-4">
                           <h3 className="text-lg font-medium">Client Approval</h3>
                           <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => appendApproval(defaultApprovalEntry)}
                            >
                              <PlusCircle className="mr-2 h-4 w-4" />
                              Add Approval
                            </Button>
                        </div>
                        <div className="space-y-4">
                          {approvalFields.map((field, index) => (
                            <div key={field.id} className="space-y-4 rounded-md border p-4 relative">
                               <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                                  onClick={() => removeApproval(index)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                                <div className="flex justify-between items-center">
                                    <FormLabel>Approval #{index + 1}</FormLabel>
                                    <Button type="button" variant="outline" size="sm" onClick={() => setSignatureDialog({open: true, type: 'client', index})}>
                                        <Edit className="mr-2 h-4 w-4" />
                                        {approvalsValue?.[index]?.signature ? 'Edit' : 'Add'} Signature
                                    </Button>
                                </div>
                                <div className="relative w-full min-h-40 bg-muted rounded-md flex items-center justify-center">
                                    {approvalsValue?.[index]?.signature ? (
                                    <Image src={approvalsValue[index].signature} alt="Client Signature Preview" fill style={{ objectFit: 'contain' }} className="p-2"/>
                                    ) : (
                                    <span className="text-sm text-muted-foreground">No signature provided</span>
                                    )}
                                </div>
                                 <Controller
                                    control={control}
                                    name={`approvals.${index}.name`}
                                    render={({ field: { onChange, value } }) => (
                                    <FormItem className="flex flex-col">
                                        <FormLabel>Contact Person Name</FormLabel>
                                        <Popover open={openPopovers.approval[index]} onOpenChange={(isOpen) => setOpenPopovers(prev => ({...prev, approval: {...prev.approval, [index]: isOpen}}))}>
                                        <PopoverTrigger asChild>
                                            <FormControl>
                                            <div className="relative">
                                                <Input
                                                placeholder="Type or select a contact"
                                                value={value || ''}
                                                onChange={(e) => onChange(e.target.value)}
                                                className="pr-10"
                                                />
                                                <ChevronsUpDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 shrink-0 opacity-50" />
                                            </div>
                                            </FormControl>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                            <Command>
                                            <CommandInput placeholder="Search contact..." />
                                            <CommandList>
                                                <CommandEmpty>No contact found for this client.</CommandEmpty>
                                                <CommandGroup>
                                                {(selectedClient?.contactPersons || []).map((contact, contactIndex) => (
                                                    <CommandItem
                                                    value={`${contact.firstName || ''} ${contact.lastName || ''}`}
                                                    key={contactIndex}
                                                    onSelect={() => {
                                                        onChange(`${contact.firstName || ''} ${contact.lastName || ''}`.trim());
                                                        setValue(`approvals.${index}.position`, contact.occupation || '');
                                                        setOpenPopovers(prev => ({...prev, approval: {...prev.approval, [index]: false}}));
                                                    }}
                                                    >
                                                    <Check
                                                        className={cn(
                                                        "mr-2 h-4 w-4",
                                                        value === `${contact.firstName || ''} ${contact.lastName || ''}`.trim() ? "opacity-100" : "opacity-0"
                                                        )}
                                                    />
                                                    {`${contact.firstName || ''} ${contact.lastName || ''}`.trim()}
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
                                  name={`approvals.${index}.position`}
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Position (Optional)</FormLabel>
                                      <FormControl>
                                        <Input placeholder="e.g. Project Manager" {...field} />
                                      </FormControl>
                                    </FormItem>
                                  )}
                                />
                            </div>
                          ))}
                        </div>
                    </div>

                 </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
              <Button type="button" variant="secondary" asChild>
                <Link href="/report-data">Cancel</Link>
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </main>
     <SignatureDialog
        isOpen={signatureDialog.open}
        onClose={() => setSignatureDialog({open: false, type: 'engineer'})}
        value={signatureDialog.type === 'engineer' ? signatureValue : (signatureDialog.index !== undefined ? approvalsValue?.[signatureDialog.index]?.signature : '')}
        onSave={handleSignatureSave}
      />
    </>
  );
}

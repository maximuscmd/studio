
'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  useForm,
  Controller,
  useFieldArray,
  FormProvider,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover';
import {
  Command,
  CommandInput,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import {
  reportFormSchema,
  type Attachment,
  type ManualEngineer,
  type ReportFormData,
  type Client,
  activitySchema,
  workSchema,
} from '@/lib/schema';
import {
  ArrowLeft,
  Home,
  CalendarIcon,
  Check,
  ChevronsUpDown,
  PlusCircle,
  Trash2,
  Paperclip,
  Loader2,
  Eye,
  Edit,
  LogOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { AttachmentPreview } from '@/components/attachment-preview';
import { useClients } from '@/contexts/client-context';
import { useEngineers } from '@/contexts/engineer-context';
import { useReports } from '@/contexts/report-context';
import { SignatureDialog } from '@/components/signature-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { useAuth } from '@/contexts/auth-context';

type ReportFormValues = z.infer<typeof reportFormSchema>;
type ActivityFormValues = z.infer<typeof activitySchema>;
type WorkFormValues = z.infer<typeof workSchema>;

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

const ActivityDialog = ({
  isOpen,
  onClose,
  workForm,
  activityIndex,
}: {
  isOpen: boolean;
  onClose: () => void;
  workForm: any; 
  activityIndex: number;
}) => {
  const { control, watch, setValue } = workForm;
  const { toast } = useToast();
  const [attachmentProcessing, setAttachmentProcessing] = useState(false);
  const attachmentInputRef = useRef<HTMLInputElement | null>(null);

  const fieldNamePrefix = `activities.${activityIndex}` as const;

  const {
    fields: attachmentFields,
    append: appendAttachment,
    remove: removeAttachment,
  } = useFieldArray({
    control,
    name: `${fieldNamePrefix}.attachments`,
  });

  const startTime = watch(`${fieldNamePrefix}.startTime`);
  const endTime = watch(`${fieldNamePrefix}.endTime`);

  useEffect(() => {
    if (startTime && endTime) {
      const start = new Date(`1970-01-01T${startTime}:00`);
      let end = new Date(`1970-01-01T${endTime}:00`);

      if (end <= start) {
        end.setDate(end.getDate() + 1);
      }
      
      const diffMs = end.getTime() - start.getTime();
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      setValue(`${fieldNamePrefix}.totalTime`, `${diffHours}h ${diffMins}m`);
    } else {
      setValue(`${fieldNamePrefix}.totalTime`, '');
    }
  }, [startTime, endTime, setValue, fieldNamePrefix]);


  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setAttachmentProcessing(true);
    try {
      for (const file of Array.from(files)) {
        let dataUrl: string;
        if (file.type.startsWith('image/')) {
          dataUrl = await compressImage(file);
        } else {
          dataUrl = await fileToDataUri(file);
        }
        appendAttachment({
          name: file.name,
          type: file.type,
          url: dataUrl,
          comment: '',
        });
      }
    } catch (error) {
      toast({
        title: 'Attachment Error',
        description: 'Failed to process one or more files.',
        variant: 'destructive',
      });
    } finally {
      setAttachmentProcessing(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleDialogSave = () => {
    onClose();
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>
            Edit Activity
          </DialogTitle>
        </DialogHeader>
        <div className="flex-grow flex flex-col space-y-4 overflow-hidden">
            <div className="flex-grow space-y-4 overflow-y-auto pr-2">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <FormField
                  control={control}
                  name={`${fieldNamePrefix}.startTime`}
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
                  control={control}
                  name={`${fieldNamePrefix}.endTime`}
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
                  control={control}
                  name={`${fieldNamePrefix}.totalTime`}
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
              <FormField
                control={control}
                name={`${fieldNamePrefix}.content`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Activity Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe the activities, progress, and any issues..."
                        className="resize-y min-h-[200px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="space-y-2">
                <FormLabel>Attachments</FormLabel>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {attachmentFields.map((att, attIndex) => (
                    <AttachmentPreview
                      key={att.id}
                      attachment={att as Attachment}
                      onRemove={() => removeAttachment(attIndex)}
                      control={control}
                      fieldName={`${fieldNamePrefix}.attachments.${attIndex}.comment`}
                    />
                  ))}
                </div>
                <Input
                  ref={attachmentInputRef}
                  type="file"
                  className="hidden"
                  multiple
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => attachmentInputRef.current?.click()}
                  disabled={attachmentProcessing}
                >
                  {attachmentProcessing ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Paperclip className="mr-2 h-4 w-4" />
                  )}
                  {attachmentProcessing ? 'Processing...' : 'Add Attachment'}
                </Button>
                <FormField
                  control={control}
                  name={`${fieldNamePrefix}.attachments`}
                  render={({ fieldState }) => <FormMessage>{fieldState.error?.message}</FormMessage>}
                />
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="secondary">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="button" onClick={handleDialogSave}>Save Changes</Button>
            </DialogFooter>
          </div>
      </DialogContent>
    </Dialog>
  );
};


const WorkEntryDialog = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  parentDate,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: WorkFormValues) => void;
  initialData?: WorkFormValues | null;
  parentDate: Date;
}) => {
  const workForm = useForm<WorkFormValues>({
    resolver: zodResolver(workSchema),
  });

  const { engineers } = useEngineers();
  const { authenticatedTechnician } = useAuth();
  const [openPopovers, setOpenPopovers] = useState<{ engineer: boolean }>({
    engineer: false,
  });
  const [dialogState, setDialogState] = useState<{
    isOpen: boolean;
    activityIndex: number | null;
  }>({ isOpen: false, activityIndex: null });

  const { control, watch, setValue, trigger, reset } = workForm;

  const {
    fields: activityFields,
    append: appendActivity,
    remove: removeActivity,
  } = useFieldArray({
    control,
    name: `activities`,
  });

  useEffect(() => {
    if (isOpen) {
      let defaultValues = initialData ? 
        { ...initialData, date: initialData.date ? new Date(initialData.date) : parentDate } 
        : { ...defaultWorkEntry, date: parentDate };

      if (!initialData && authenticatedTechnician) {
        defaultValues.engineer = {
          firstName: authenticatedTechnician.firstName,
          lastName: authenticatedTechnician.lastName || '',
          specialization: authenticatedTechnician.specialization || '',
        };
      }
      reset(defaultValues);
    }
  }, [isOpen, initialData, reset, parentDate, authenticatedTechnician]);


  const handleOpenActivityDialog = (index: number) => {
    setDialogState({ isOpen: true, activityIndex: index });
  }

  const handleAddNewActivity = () => {
    appendActivity({ content: '', startTime: '', endTime: '', totalTime: '', attachments: [] });
  }

  const handleDialogSave = (data: WorkFormValues) => {
    onSave(data);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>
            {initialData ? 'Edit Work Entry' : 'Add New Work Entry'}
          </DialogTitle>
        </DialogHeader>
        <FormProvider {...workForm}>
          <form
            onSubmit={workForm.handleSubmit(handleDialogSave)}
            className="flex-grow flex flex-col space-y-4 overflow-hidden"
          >
            <div className="flex-grow space-y-4 overflow-y-auto pr-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={control}
                  name="date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Work Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={'outline'}
                              className={cn(
                                'w-full pl-3 text-left font-normal',
                                !field.value && 'text-muted-foreground'
                              )}
                            >
                              {field.value ? (
                                format(new Date(field.value), 'PPP')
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
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="machineName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Machine Name (Optional)</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. CNC Machine XYZ-123"
                          {...field}
                          value={field.value || ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-4 rounded-md border p-4 relative">
                <h3 className="text-lg font-medium">Engineer</h3>
                 {authenticatedTechnician ? (
                  <div className="space-y-1">
                    <p className="font-medium">{authenticatedTechnician.firstName} {authenticatedTechnician.lastName}</p>
                    <p className="text-sm text-muted-foreground">{authenticatedTechnician.specialization}</p>
                  </div>
                 ) : (
                  <>
                  <Controller
                    control={control}
                    name="engineer"
                    render={({ field: { onChange, value } }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Engineer Name</FormLabel>
                        <Popover
                          open={openPopovers.engineer}
                          onOpenChange={(isOpen) =>
                            setOpenPopovers((prev) => ({ ...prev, engineer: isOpen }))
                          }
                        >
                          <PopoverTrigger asChild>
                            <FormControl>
                              <div className="relative">
                                <Input
                                  placeholder="Type or select an engineer"
                                  value={value?.firstName || ''}
                                  onChange={(e) => {
                                    const typedValue = e.target.value;
                                    onChange({ ...(value || {}), firstName: typedValue });
                                    if (!openPopovers.engineer) {
                                      setOpenPopovers((prev) => ({
                                        ...prev,
                                        engineer: true,
                                      }));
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
                                <CommandEmpty>
                                  No engineer found. You can add a new one.
                                </CommandEmpty>
                                <CommandGroup>
                                  {engineers.map((engineer) => (
                                    <CommandItem
                                      value={`${engineer.firstName} ${
                                        engineer.lastName || ''
                                      }`}
                                      key={engineer.id}
                                      onSelect={() => {
                                        const newEngineerValue: ManualEngineer = {
                                          firstName: engineer.firstName,
                                          lastName: engineer.lastName || '',
                                          specialization:
                                            engineer.specialization || '',
                                        };
                                        onChange(newEngineerValue);
                                        setOpenPopovers((prev) => ({
                                          ...prev,
                                          engineer: false,
                                        }));
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          'mr-2 h-4 w-4',
                                          value?.firstName === engineer.firstName &&
                                            value?.lastName === engineer.lastName
                                            ? 'opacity-100'
                                            : 'opacity-0'
                                        )}
                                      />
                                      <div className="flex flex-col">
                                        <span>{`${engineer.firstName} ${
                                          engineer.lastName || ''
                                        }`}</span>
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
                    control={control}
                    name="engineer.specialization"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Occupation/Position</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g. Lead Technician"
                            {...field}
                            value={field.value || ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  </>
                 )}
              </div>

              <div className="space-y-4 rounded-md border p-4">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium">Activities</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddNewActivity}
                  >
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Activity
                  </Button>
                </div>
                <div className="space-y-2">
                  {activityFields.map((activity, index) => (
                    <div
                      key={activity.id}
                      className="flex justify-between items-center p-2 border rounded-md"
                    >
                      <div className="flex-1 truncate pr-4">
                        <p className="font-medium text-sm">
                          {activity.content || `Activity #${index + 1}`}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {activity.attachments?.length || 0} attachments
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenActivityDialog(index)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => removeActivity(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {activityFields.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No activities added yet.
                    </p>
                  )}
                </div>
                <FormField
                  control={control}
                  name="activities"
                  render={({ fieldState }) => (
                    <FormMessage>
                      {fieldState.error?.message ||
                        (fieldState.error as any)?.root?.message}
                    </FormMessage>
                  )}
                />
              </div>
              {dialogState.isOpen && dialogState.activityIndex !== null && (
                <ActivityDialog
                  isOpen={dialogState.isOpen}
                  onClose={() => setDialogState({ isOpen: false, activityIndex: null })}
                  workForm={workForm}
                  activityIndex={dialogState.activityIndex}
                />
              )}
            </div>

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="secondary">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit">Save Work Entry</Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
};

export default function NewReportPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { clients } = useClients();
  const { addReport } = useReports();
  const { authenticatedTechnician, logout } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [
    signatureDialog,
    setSignatureDialog,
  ] = useState<{ open: boolean; type: 'engineer' | 'client'; index?: number }>({
    open: false,
    type: 'engineer',
  });
  const [openPopovers, setOpenPopovers] = useState<{
    client: boolean;
    approval: { [key: number]: boolean };
  }>({ client: false, approval: {} });
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [
    workDialogState,
    setWorkDialogState,
  ] = useState<{ isOpen: boolean; workIndex: number | null }>({
    isOpen: false,
    workIndex: null,
  });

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

  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: 'works',
  });

  const {
    fields: approvalFields,
    append: appendApproval,
    remove: removeApproval,
  } = useFieldArray({
    control: form.control,
    name: 'approvals',
  });

  const { watch, setValue, getValues, control, trigger } = form;
  const clientName = watch('clientName');
  const firstEngineer = watch('works.0.engineer');
  const signatureValue = watch('signature');
  const approvalsValue = watch('approvals');
  const worksValue = watch('works');
  
  useEffect(() => {
    // If there's an authenticated technician, set them as the default for the first work entry
    if (authenticatedTechnician && getValues('works').length === 0) {
      append({
        ...defaultWorkEntry,
        engineer: {
          firstName: authenticatedTechnician.firstName,
          lastName: authenticatedTechnician.lastName || '',
          specialization: authenticatedTechnician.specialization || '',
        }
      });
    }
  }, [authenticatedTechnician, getValues, append]);

  useEffect(() => {
    const client = clients.find(
      (c) => c.name.toLowerCase() === (clientName || '').toLowerCase()
    );
    setSelectedClient(client || null);
  }, [clientName, clients, setValue]);

  const onSubmit = async (data: ReportFormValues) => {
    setIsSubmitting(true);
    try {
      const clientForReport = clients.find(
        (c) => c.name.toLowerCase() === data.clientName.toLowerCase()
      );

      const newReportData: ReportFormData = {
        ...data,
        ownerId: authenticatedTechnician?.id, // Assign ownerId if technician is logged in
        reportCode: `${clientForReport?.code || 'REP'}-${format(
          data.date,
          'yyyyMMdd'
        )}-${Math.floor(1000 + Math.random() * 9000)}`,
        client: clientForReport
          ? {
              id: clientForReport.id,
              name: clientForReport.name,
              code: clientForReport.code,
              email: clientForReport.email,
              phone: clientForReport.phone,
              address: clientForReport.address,
            }
          : { name: data.clientName },
      };

      await addReport(newReportData);

      toast({
        title: 'Report Created',
        description: `Report for "${data.clientName}" has been successfully created.`,
        action: (
          <Button variant="outline" size="sm" asChild>
            <Link href="/report-data">
              <Eye className="mr-2 h-4 w-4" />
              View List
            </Link>
          </Button>
        ),
      });
      form.reset();
    } catch (error) {
      toast({
        title: 'Error Creating Report',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
      console.error('Error adding document: ', error);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleLogout = () => {
    logout();
    router.push('/auth/technician');
  }

  const handleSignatureSave = (newSignature: string) => {
    if (signatureDialog.type === 'engineer') {
      setValue('signature', newSignature, {
        shouldValidate: true,
        shouldDirty: true,
      });
    } else if (
      signatureDialog.type === 'client' &&
      signatureDialog.index !== undefined
    ) {
      setValue(`approvals.${signatureDialog.index}.signature`, newSignature, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
    setSignatureDialog({ open: false, type: 'engineer' });
  };

  const handleOpenWorkDialog = (index: number | null = null) => {
    setWorkDialogState({ isOpen: true, workIndex: index });
  };

  const handleSaveWorkEntry = (data: WorkFormValues) => {
    if (workDialogState.workIndex !== null) {
      update(workDialogState.workIndex, data);
    } else {
      append(data);
    }
    trigger('works');
  };

  const initialDataForWorkDialog =
    workDialogState.workIndex !== null
      ? worksValue?.[workDialogState.workIndex]
      : null;

  return (
    <>
      <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <Link href="/" passHref>
              <Button variant="outline" size="icon">
                <Home className="h-4 w-4" />
              </Button>
            </Link>
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">
              New Report
            </h1>
          </div>
          {authenticatedTechnician && (
            <div className="flex items-center gap-2">
                <p className="text-sm text-muted-foreground hidden sm:block">
                  Logged in as <span className="font-semibold text-foreground">{authenticatedTechnician.firstName}</span>
                </p>
                <Button variant="outline" onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" /> Logout
                </Button>
            </div>
          )}
        </div>
        <FormProvider {...form}>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle>Report Details</CardTitle>
                  <CardDescription>
                    Fill in the details below to create a new report.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 rounded-md border p-4">
                    <h3 className="text-lg font-medium">Client</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="clientName"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>Company Name</FormLabel>
                            <Popover
                              open={openPopovers.client}
                              onOpenChange={(isOpen) =>
                                setOpenPopovers((prev) => ({ ...prev, client: isOpen }))
                              }
                            >
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <div className="relative">
                                    <Input
                                      placeholder="Type or select a client"
                                      {...field}
                                      onChange={(e) => {
                                        const typedValue = e.target.value;
                                        field.onChange(typedValue);
                                        if (!openPopovers.client) {
                                          setOpenPopovers((prev) => ({
                                            ...prev,
                                            client: true,
                                          }));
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
                                    <CommandEmpty>
                                      No client found. You can add a new one.
                                    </CommandEmpty>
                                    <CommandGroup>
                                      {clients.map((client) => (
                                        <CommandItem
                                          value={client.name}
                                          key={client.id}
                                          onSelect={() => {
                                            form.setValue(
                                              'clientName',
                                              client.name
                                            );
                                            setOpenPopovers((prev) => ({
                                              ...prev,
                                              client: false,
                                            }));
                                          }}
                                        >
                                          <Check
                                            className={cn(
                                              'mr-2 h-4 w-4',
                                              client.name.toLowerCase() ===
                                                (
                                                  form.getValues(
                                                    'clientName'
                                                  ) || ''
                                                ).toLowerCase()
                                                ? 'opacity-100'
                                                : 'opacity-0'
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
                        name="date"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>Report Date</FormLabel>
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant={'outline'}
                                    className={cn(
                                      'w-full pl-3 text-left font-normal',
                                      !field.value && 'text-muted-foreground'
                                    )}
                                  >
                                    {field.value ? (
                                      format(field.value, 'PPP')
                                    ) : (
                                      <span>Pick a date</span>
                                    )}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent
                                className="w-auto p-0"
                                align="start"
                              >
                                <Calendar
                                  mode="single"
                                  selected={field.value}
                                  onSelect={(date) => {
                                    if (date) {
                                      field.onChange(date);
                                      getValues('works').forEach(
                                        (work, index) => {
                                          setValue(
                                            `works.${index}.date`,
                                            date
                                          );
                                        }
                                      );
                                    }
                                  }}
                                  disabled={(date) =>
                                    date > new Date() ||
                                    date < new Date('1900-01-01')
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
                          <FormItem className="md:col-span-2">
                            <FormLabel>Report Title</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="e.g. Weekly Progress Report"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <div className="space-y-4 rounded-md border p-4">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-medium">Work Entries</h3>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenWorkDialog()}
                      >
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Work Entry
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {fields.map((work, index) => (
                        <div
                          key={work.id}
                          className="flex justify-between items-center p-2 border rounded-md"
                        >
                          <div className="flex-1 truncate pr-4">
                            <p className="font-medium text-sm">
                              Work on {format(work.date, 'PPP')} for{' '}
                              {work.machineName || 'N/A'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              by {work.engineer?.firstName || 'N/A'} -{' '}
                              {work.activities?.length || 0} activities
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenWorkDialog(index)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:text-destructive"
                              onClick={() => remove(index)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                      {fields.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4">
                          No work entries added yet.
                        </p>
                      )}
                      <FormField
                        control={control}
                        name="works"
                        render={({ fieldState }) => (
                          <FormMessage>{fieldState.error?.message}</FormMessage>
                        )}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4 rounded-md border p-4">
                      <div className="flex justify-between items-center">
                        <FormLabel>Engineer Signature</FormLabel>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setSignatureDialog({ open: true, type: 'engineer' })
                          }
                        >
                          <Edit className="mr-2 h-4 w-4" />
                          {signatureValue
                            ? 'Edit Signature'
                            : 'Add Signature'}
                        </Button>
                      </div>
                      <div className="relative w-full min-h-40 bg-muted rounded-md flex items-center justify-center">
                        {signatureValue ? (
                          <Image
                            src={signatureValue}
                            alt="Signature Preview"
                            fill
                            style={{ objectFit: 'contain' }}
                            className="p-2"
                          />
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            No signature provided
                          </span>
                        )}
                      </div>
                      {firstEngineer?.firstName && (
                        <div className="pt-2">
                          <p className="font-medium leading-none">
                            {(
                              firstEngineer.firstName +
                              ' ' +
                              (firstEngineer.lastName || '')
                            ).trim()}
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
                          <div
                            key={field.id}
                            className="space-y-4 rounded-md border p-4 relative"
                          >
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
                              <FormLabel>Client</FormLabel>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  setSignatureDialog({
                                    open: true,
                                    type: 'client',
                                    index,
                                  })
                                }
                              >
                                <Edit className="mr-2 h-4 w-4" />
                                {approvalsValue?.[index]?.signature
                                  ? 'Edit'
                                  : 'Add'}{' '}
                                Signature
                              </Button>
                            </div>
                            <div className="relative w-full min-h-40 bg-muted rounded-md flex items-center justify-center">
                              {approvalsValue?.[index]?.signature ? (
                                <Image
                                  src={approvalsValue[index].signature}
                                  alt="Client Signature Preview"
                                  fill
                                  style={{ objectFit: 'contain' }}
                                  className="p-2"
                                />
                              ) : (
                                <span className="text-sm text-muted-foreground">
                                  No signature provided
                                </span>
                              )}
                            </div>
                            <Controller
                              control={control}
                              name={`approvals.${index}.name`}
                              render={({ field: { onChange, value } }) => (
                                <FormItem className="flex flex-col">
                                  <FormLabel>Contact Person Name</FormLabel>
                                  <Popover
                                    open={openPopovers.approval[index]}
                                    onOpenChange={(isOpen) =>
                                      setOpenPopovers((prev) => ({
                                        ...prev,
                                        approval: {
                                          ...prev.approval,
                                          [index]: isOpen,
                                        },
                                      }))
                                    }
                                  >
                                    <PopoverTrigger asChild>
                                      <FormControl>
                                        <div className="relative">
                                          <Input
                                            placeholder="Type or select a contact"
                                            value={value || ''}
                                            onChange={(e) =>
                                              onChange(e.target.value)
                                            }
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
                                          <CommandEmpty>
                                            No contact found for this client.
                                          </CommandEmpty>
                                          <CommandGroup>
                                            {(
                                              selectedClient?.contactPersons ||
                                              []
                                            ).map((contact, contactIndex) => (
                                              <CommandItem
                                                value={`${
                                                  contact.firstName || ''
                                                } ${contact.lastName || ''}`}
                                                key={contactIndex}
                                                onSelect={() => {
                                                  onChange(
                                                    `${
                                                      contact.firstName || ''
                                                    } ${
                                                      contact.lastName || ''
                                                    }`.trim()
                                                  );
                                                  setValue(
                                                    `approvals.${index}.position`,
                                                    contact.occupation || ''
                                                  );
                                                  setOpenPopovers((prev) => ({
                                                    ...prev,
                                                    approval: {
                                                      ...prev.approval,
                                                      [index]: false,
                                                    },
                                                  }));
                                                }}
                                              >
                                                <Check
                                                  className={cn(
                                                    'mr-2 h-4 w-4',
                                                    value ===
                                                      `${
                                                        contact.firstName || ''
                                                      } ${
                                                        contact.lastName || ''
                                                      }`.trim()
                                                      ? 'opacity-100'
                                                      : 'opacity-0'
                                                  )}
                                                />
                                                {`${
                                                  contact.firstName || ''
                                                } ${
                                                  contact.lastName || ''
                                                }`.trim()}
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
                                    <Input
                                      placeholder="e.g. Project Manager"
                                      {...field}
                                    />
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
                    {isSubmitting ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    {isSubmitting ? 'Creating...' : 'Create Report'}
                  </Button>
                </CardFooter>
              </Card>
            </form>
          </Form>
        </FormProvider>
      </main>
      <SignatureDialog
        isOpen={signatureDialog.open}
        onClose={() => setSignatureDialog({ open: false, type: 'engineer' })}
        value={
          signatureDialog.type === 'engineer'
            ? signatureValue
            : signatureDialog.index !== undefined
            ? approvalsValue?.[signatureDialog.index]?.signature
            : ''
        }
        onSave={handleSignatureSave}
      />
      {workDialogState.isOpen && (
        <WorkEntryDialog
          isOpen={workDialogState.isOpen}
          onClose={() => setWorkDialogState({ isOpen: false, workIndex: null })}
          onSave={handleSaveWorkEntry}
          initialData={initialDataForWorkDialog}
          parentDate={getValues('date')}
        />
      )}
    </>
  );
}

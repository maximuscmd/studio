
'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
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
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Home, Loader2, Eye, Check, PlusCircle, Trash2, CalendarIcon, Edit, ChevronsUpDown, User } from 'lucide-react';
import { useClients } from '@/contexts/client-context';
import { useEngineers } from '@/contexts/engineer-context';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { expenseReportFormSchema, type ExpenseReportFormValues } from '@/lib/schema';
import { useExpenseReports } from '@/contexts/expense-report-context';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { categories, currencies, getCategoryName, getCurrencyLabel } from '@/lib/categories';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { SignatureDialog } from '@/components/signature-dialog';
import { useAuth } from '@/contexts/auth-context';


const defaultTransaction = {
    title: '',
    amount: 0,
    type: 'debit' as const,
    date: new Date(),
    categoryId: 'cat-08', // Default to 'Other'
    currency: 'IDR',
};

export default function NewExpenseReportPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { clients } = useClients();
  const { engineers } = useEngineers();
  const { addReport } = useExpenseReports();
  const { authenticatedTechnician, isAdmin } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [openClientPopover, setOpenClientPopover] = useState(false);
  const [openEngineerPopover, setOpenEngineerPopover] = useState(false);
  const [openCategoryDialog, setOpenCategoryDialog] = useState<Record<number, boolean>>({});
  const [openCurrencyPopover, setOpenCurrencyPopover] = useState<Record<number, boolean>>({});
  const [openTypeDialog, setOpenTypeDialog] = useState<Record<number, boolean>>({});
  const [isSignatureDialogOpen, setIsSignatureDialogOpen] = useState(false);

  const form = useForm<ExpenseReportFormValues>({
    resolver: zodResolver(expenseReportFormSchema),
    defaultValues: {
      title: '',
      clientId: '',
      engineerSignature: '',
      transactions: [],
      ownerId: '',
    },
  });

  const { control, watch, setValue, getValues, reset } = form;
  
  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: 'transactions'
  });

  useEffect(() => {
    // If a non-admin technician is logged in, set their ID as the engineer.
    if (authenticatedTechnician && !isAdmin) {
        setValue('ownerId', authenticatedTechnician.id);
    }
  }, [authenticatedTechnician, isAdmin, setValue]);

  const selectedClientId = watch('clientId');
  const signatureValue = watch('engineerSignature');
  
  const selectedClient = clients.find(c => c.id === selectedClientId);
  const engineer = engineers.find(e => e.id === form.getValues('ownerId'));
  const transactionValues = watch('transactions');

  const transactionTypes = [
    { value: 'debit', label: 'Debit' },
    { value: 'credit', label: 'Credit' },
  ];

  const onSubmit = async (data: ExpenseReportFormValues) => {
    setIsSubmitting(true);
    try {
      // Ensure ownerId is set. If admin is creating, owner is the selected engineer.
      // If technician is creating, owner is themselves.
      const reportDataWithOwner = {
        ...data,
        ownerId: data.ownerId || authenticatedTechnician?.id,
      };

      await addReport(reportDataWithOwner);
      toast({
        title: 'Expense Report Added',
        description: `The report "${data.title}" has been successfully added.`,
        action: (
          <Button variant="outline" size="sm" asChild>
            <Link href="/expense-report/overview">
              <Eye className="mr-2 h-4 w-4" />
              View List
            </Link>
          </Button>
        ),
      });
      router.push('/expense-report/overview');
    } catch (error) {
      toast({
        title: 'Error Adding Report',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
      console.error('Error adding report: ', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="outline" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
          <span className="sr-only">Back</span>
        </Button>
        <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">
          New Expense Report
        </h1>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card>
                <CardHeader>
                <CardTitle>Report Details</CardTitle>
                <CardDescription>
                    Fill in the details for the new expense report.
                </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                <div className="space-y-4 rounded-md border p-4">
                    <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Title</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g. Project Alpha Kickoff" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                        control={form.control}
                        name="ownerId"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                                <FormLabel>Technician</FormLabel>
                                {isAdmin ? (
                                    <Popover open={openEngineerPopover} onOpenChange={setOpenEngineerPopover}>
                                        <PopoverTrigger asChild>
                                            <FormControl>
                                                <Button variant="outline" role="combobox" className={cn("w-full justify-between", !field.value && "text-muted-foreground")}>
                                                    {field.value ? engineers.find(e => e.id === field.value)?.firstName : "Select Technician"}
                                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                </Button>
                                            </FormControl>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                            <Command>
                                                <CommandInput placeholder="Search technician..." />
                                                <CommandList>
                                                    <CommandEmpty>No technician found.</CommandEmpty>
                                                    <CommandGroup>
                                                        {engineers.map((e) => (
                                                            <CommandItem value={e.firstName} key={e.id} onSelect={() => {
                                                                setValue("ownerId", e.id);
                                                                setOpenEngineerPopover(false);
                                                            }}>
                                                                <Check className={cn("mr-2 h-4 w-4", e.id === field.value ? "opacity-100" : "opacity-0")} />
                                                                {e.firstName} {e.lastName || ''}
                                                            </CommandItem>
                                                        ))}
                                                    </CommandGroup>
                                                </CommandList>
                                            </Command>
                                        </PopoverContent>
                                    </Popover>
                                ) : (
                                    <div className="flex items-center gap-2 p-3 bg-muted rounded-md">
                                       <User className="h-5 w-5 text-muted-foreground" />
                                       <span className="font-medium">{authenticatedTechnician?.firstName || ''} {authenticatedTechnician?.lastName || ''}</span>
                                    </div>
                                )}
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                      control={form.control}
                      name="clientId"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Client (Optional)</FormLabel>
                           <Popover open={openClientPopover} onOpenChange={setOpenClientPopover}>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  role="combobox"
                                  className={cn("w-full justify-between", !field.value && "text-muted-foreground")}
                                >
                                  {field.value ? clients.find((client) => client.id === field.value)?.name : "Select client"}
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
                                          form.setValue("clientId", field.value === client.id ? "" : client.id);
                                          setOpenClientPopover(false);
                                        }}
                                      >
                                        <Check
                                          className={cn("mr-2 h-4 w-4", client.id === field.value ? "opacity-100" : "opacity-0")}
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
                    <div className="space-y-2 pt-2">
                        <div className="flex justify-between items-center">
                            <FormLabel>Engineer Signature</FormLabel>
                            <Button type="button" variant="outline" size="sm" onClick={() => setIsSignatureDialogOpen(true)}>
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
                        {engineer && (
                            <div className="pt-2 text-right text-sm">
                                <p className="font-medium leading-none">
                                    {engineer.firstName} {engineer.lastName || ''}
                                </p>
                            </div>
                        )}
                        <FormField
                            control={form.control}
                            name="engineerSignature"
                            render={({ field }) => ( <FormMessage /> )}
                        />
                    </div>
                </div>
                </CardContent>
            </Card>

            <Card>
                 <CardHeader>
                    <CardTitle>Transactions</CardTitle>
                    <CardDescription>
                        Add transactions for this report.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="min-w-[200px]">Description</TableHead>
                                    <TableHead className="min-w-[150px]">Date</TableHead>
                                    <TableHead className="min-w-[150px]">Category</TableHead>
                                    <TableHead className="min-w-[120px]">Type</TableHead>
                                    <TableHead className="min-w-[120px]">Amount</TableHead>
                                    <TableHead className="min-w-[180px]">Currency</TableHead>
                                    <TableHead className="w-[50px]"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {fields.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-24 text-center">
                                            No transactions yet. Click below to add one.
                                        </TableCell>
                                    </TableRow>
                                )}
                                {fields.map((field, index) => (
                                    <TableRow key={field.id}>
                                        <TableCell>
                                            <FormField
                                                control={control}
                                                name={`transactions.${index}.title`}
                                                render={({ field }) => (
                                                    <Input {...field} placeholder="e.g., Lunch" />
                                                )}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <FormField
                                                control={control}
                                                name={`transactions.${index}.date`}
                                                render={({ field }) => (
                                                    <Popover>
                                                        <PopoverTrigger asChild>
                                                            <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
                                                                <CalendarIcon className="mr-2 h-4 w-4" />
                                                                {field.value ? format(new Date(field.value), "PPP") : <span>Pick a date</span>}
                                                            </Button>
                                                        </PopoverTrigger>
                                                        <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value ? new Date(field.value) : undefined} onSelect={field.onChange} initialFocus /></PopoverContent>
                                                    </Popover>
                                                )}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Dialog open={openCategoryDialog[index]} onOpenChange={(isOpen) => setOpenCategoryDialog(prev => ({...prev, [index]: isOpen}))}>
                                                <DialogTrigger asChild>
                                                    <Button variant="outline" className="w-full justify-start font-normal">
                                                        {getCategoryName(transactionValues[index]?.categoryId) || "Select Category"}
                                                    </Button>
                                                </DialogTrigger>
                                                <DialogContent>
                                                    <DialogHeader><DialogTitle>Select Category</DialogTitle></DialogHeader>
                                                    <Command>
                                                        <CommandInput placeholder="Search category..." />
                                                        <CommandList>
                                                            <CommandEmpty>No category found.</CommandEmpty>
                                                            <CommandGroup>
                                                                {categories.map((cat) => (
                                                                <CommandItem
                                                                    key={cat.id}
                                                                    value={cat.name}
                                                                    onSelect={() => {
                                                                        setValue(`transactions.${index}.categoryId`, cat.id);
                                                                        setOpenCategoryDialog(prev => ({...prev, [index]: false}));
                                                                    }}
                                                                >
                                                                    <Check className={cn("mr-2 h-4 w-4", transactionValues[index]?.categoryId === cat.id ? "opacity-100" : "opacity-0")} />
                                                                    {cat.name}
                                                                </CommandItem>
                                                                ))}
                                                            </CommandGroup>
                                                        </CommandList>
                                                    </Command>
                                                </DialogContent>
                                            </Dialog>
                                        </TableCell>
                                        <TableCell>
                                            <Dialog open={openTypeDialog[index]} onOpenChange={(isOpen) => setOpenTypeDialog(prev => ({...prev, [index]: isOpen}))}>
                                                <DialogTrigger asChild>
                                                    <Button variant="outline" className="w-full justify-start font-normal capitalize">
                                                        {transactionValues[index]?.type || "Select Type"}
                                                    </Button>
                                                </DialogTrigger>
                                                <DialogContent>
                                                    <DialogHeader><DialogTitle>Select Type</DialogTitle></DialogHeader>
                                                    <Command>
                                                        <CommandInput placeholder="Search type..." />
                                                        <CommandList>
                                                            <CommandEmpty>No type found.</CommandEmpty>
                                                            <CommandGroup>
                                                                {transactionTypes.map((type) => (
                                                                <CommandItem
                                                                    key={type.value}
                                                                    value={type.label}
                                                                    onSelect={() => {
                                                                        setValue(`transactions.${index}.type`, type.value as 'credit' | 'debit');
                                                                        setOpenTypeDialog(prev => ({...prev, [index]: false}));
                                                                    }}
                                                                >
                                                                    <Check className={cn("mr-2 h-4 w-4", transactionValues[index]?.type === type.value ? "opacity-100" : "opacity-0")} />
                                                                    {type.label}
                                                                </CommandItem>
                                                                ))}
                                                            </CommandGroup>
                                                        </CommandList>
                                                    </Command>
                                                </DialogContent>
                                            </Dialog>
                                        </TableCell>
                                        <TableCell>
                                            <FormField
                                                control={control}
                                                name={`transactions.${index}.amount`}
                                                render={({ field }) => (
                                                    <Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} placeholder="0" />
                                                )}
                                            />
                                        </TableCell>
                                        <TableCell>
                                           <Popover open={openCurrencyPopover[index]} onOpenChange={(isOpen) => setOpenCurrencyPopover(prev => ({...prev, [index]: isOpen}))}>
                                                <PopoverTrigger asChild>
                                                    <Button variant="outline" role="combobox" aria-expanded={openCurrencyPopover[index]} className="w-full justify-between font-normal">
                                                        {getCurrencyLabel(transactionValues[index]?.currency).split(' - ')[0] || "Select..."}
                                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                                     <Command>
                                                        <CommandInput placeholder="Search currency..." />
                                                        <CommandList>
                                                            <CommandEmpty>No currency found.</CommandEmpty>
                                                            <CommandGroup>
                                                                {currencies.map((curr) => (
                                                                <CommandItem
                                                                    key={curr.value}
                                                                    value={curr.label}
                                                                    onSelect={(currentValue) => {
                                                                        setValue(`transactions.${index}.currency`, curr.value === transactionValues[index]?.currency ? '' : curr.value);
                                                                        setOpenCurrencyPopover(prev => ({...prev, [index]: false}));
                                                                    }}
                                                                >
                                                                    <Check className={cn("mr-2 h-4 w-4", transactionValues[index]?.currency === curr.value ? "opacity-100" : "opacity-0")} />
                                                                    {curr.label}
                                                                </CommandItem>
                                                                ))}
                                                            </CommandGroup>
                                                        </CommandList>
                                                    </Command>
                                                </PopoverContent>
                                            </Popover>
                                        </TableCell>
                                        <TableCell>
                                            <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                                                <Trash2 className="h-4 w-4 text-destructive"/>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={() => append(defaultTransaction)} className='mt-4'>
                        <PlusCircle className="mr-2 h-4 w-4" /> Add Transaction
                    </Button>
                    <FormField
                        control={form.control}
                        name="transactions"
                        render={({ fieldState }) => (
                            <FormMessage>{fieldState.error?.message}</FormMessage>
                        )}
                        />
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                    <Button type="button" variant="secondary" asChild>
                        <Link href="/expense-report/overview">Cancel</Link>
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : null}
                        {isSubmitting ? 'Saving...' : 'Save Report'}
                    </Button>
                </CardFooter>
            </Card>
        </form>
      </Form>
    </main>
    <SignatureDialog
        isOpen={isSignatureDialogOpen}
        onClose={() => setIsSignatureDialogOpen(false)}
        onSave={(sig) => setValue('engineerSignature', sig, { shouldValidate: true, shouldDirty: true })}
        value={signatureValue}
    />
    </>
  );
}

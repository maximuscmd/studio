
'use client';

import { useState, useRef } from 'react';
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
import { ArrowLeft, Home, Loader2, Eye, Check, PlusCircle, Trash2, CalendarIcon, Edit, UploadCloud, FileText } from 'lucide-react';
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
import * as xlsx from 'xlsx';
import { extractTransactionsFromExcel, type ExtractTransactionsOutput } from '@/ai/flows/extract-transactions-from-excel-flow';
import { extractFromPdf } from '@/ai/flows/extract-from-pdf-flow';
import { useAuth } from '@/contexts/auth-context';


const defaultTransaction = {
    title: '',
    amount: 0,
    type: 'debit' as const,
    date: new Date(),
    categoryId: 'cat-08', // Default to 'Other'
    currency: 'IDR',
};

// Helper function to read file as Data URI using a Promise
const readFileAsDataURI = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(file);
    });
};

export default function NewExpenseReportPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { clients } = useClients();
  const { engineers } = useEngineers();
  const { addReport } = useExpenseReports();
  const { authenticatedTechnician } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [openClientDialog, setOpenClientDialog] = useState(false);
  const [openEngineerDialog, setOpenEngineerDialog] = useState(false);
  const [openCategoryDialog, setOpenCategoryDialog] = useState<Record<number, boolean>>({});
  const [openCurrencyDialog, setOpenCurrencyDialog] = useState<Record<number, boolean>>({});
  const [openTypeDialog, setOpenTypeDialog] = useState<Record<number, boolean>>({});
  const [isSignatureDialogOpen, setIsSignatureDialogOpen] = useState(false);
  const excelFileInputRef = useRef<HTMLInputElement>(null);
  const pdfFileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<ExpenseReportFormValues>({
    resolver: zodResolver(expenseReportFormSchema),
    defaultValues: {
      title: '',
      clientId: '',
      engineerId: authenticatedTechnician?.id || '',
      engineerSignature: '',
      transactions: [],
      ownerId: authenticatedTechnician?.id || '',
    },
  });

  const { control, watch, setValue, getValues, reset } = form;
  
  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: 'transactions'
  });

  const selectedClientId = watch('clientId');
  const selectedEngineerId = watch('engineerId');
  const signatureValue = watch('engineerSignature');
  
  const selectedClient = clients.find(c => c.id === selectedClientId);
  const selectedEngineer = engineers.find(e => e.id === selectedEngineerId);
  const transactionValues = watch('transactions');

  const transactionTypes = [
    { value: 'debit', label: 'Debit' },
    { value: 'credit', label: 'Credit' },
  ];

  const handleExcelImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    toast({ title: 'Importing Excel...', description: 'Please wait while we process your file.' });

    try {
        const data = await file.arrayBuffer();
        const workbook = xlsx.read(data, { type: 'buffer' });
        
        let allJsonData: any[] = [];
        // Iterate over all sheets in the workbook
        for (const sheetName of workbook.SheetNames) {
            const worksheet = workbook.Sheets[sheetName];
            const json = xlsx.utils.sheet_to_json(worksheet);
            allJsonData = allJsonData.concat(json);
        }

        if (allJsonData.length === 0) {
          toast({ title: 'Import Failed', description: 'No data found in the Excel file.', variant: 'destructive'});
          setIsImporting(false);
          return;
        }

        const result: ExtractTransactionsOutput = await extractTransactionsFromExcel({ excelData: JSON.stringify(allJsonData) });
        
        if (result.transactions.length === 0) {
          toast({ title: 'Import Failed', description: 'Could not extract any transactions from the file.', variant: 'destructive'});
          return;
        }

        const newTransactions = result.transactions.map(tx => ({
            ...defaultTransaction,
            ...tx,
            date: tx.date ? new Date(tx.date) : new Date(),
            amount: typeof tx.amount === 'number' ? tx.amount : 0,
        }));
        
        replace(newTransactions);

        toast({ title: 'Import Successful', description: `${newTransactions.length} transactions have been imported.`});

    } catch (error: any) {
        console.error("Error importing from Excel: ", error);
        const errorMessage = error.message || 'Failed to process the Excel file.';
        if (errorMessage.includes('503 Service Unavailable') || errorMessage.includes('model is overloaded')) {
             toast({ title: 'AI Service Busy', description: 'The AI service is currently overloaded. Please try again in a few moments.', variant: 'destructive'});
        } else {
             toast({ title: 'Import Error', description: errorMessage, variant: 'destructive'});
        }
    } finally {
        setIsImporting(false);
        if (event.target) event.target.value = ''; // Reset file input
    }
  };
  
   const handlePdfImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    toast({ title: 'Importing PDF...', description: 'Reading PDF content, this may take a moment.' });

    try {
        const pdfDataUri = await readFileAsDataURI(file);
        
        toast({ title: 'Extracting Transactions...', description: 'AI is analyzing the PDF content.' });
        const result = await extractFromPdf({ pdfDataUri });

        if (!result || result.transactions.length === 0) {
            toast({ title: 'Import Failed', description: 'AI could not extract any transactions from the PDF.', variant: 'destructive' });
            return;
        }
        
        const newTransactions = result.transactions.map(tx => ({
            ...defaultTransaction,
            ...tx,
            date: tx.date ? new Date(tx.date) : new Date(),
            amount: typeof tx.amount === 'number' ? tx.amount : 0,
        }));
            
        replace(newTransactions);

        toast({ title: 'Import Successful', description: `${newTransactions.length} transactions have been imported from the PDF.` });

    } catch (error: any) {
        console.error("Error importing from PDF: ", error);
        const errorMessage = error.message || 'Failed to process the PDF file.';
        if (errorMessage.includes('503 Service Unavailable') || errorMessage.includes('model is overloaded')) {
            toast({ title: 'AI Service Busy', description: 'The AI service is currently overloaded. Please try again.', variant: 'destructive'});
        } else {
            toast({ title: 'Import Error', description: errorMessage, variant: 'destructive'});
        }
    } finally {
        setIsImporting(false);
        if (event.target) event.target.value = ''; // Reset file input
    }
  };

  const onSubmit = async (data: ExpenseReportFormValues) => {
    setIsSubmitting(true);
    try {
      // Ensure ownerId is set from authenticated technician
      const reportDataWithOwner = {
        ...data,
        ownerId: authenticatedTechnician?.id,
      };

      await addReport(reportDataWithOwner);
      toast({
        title: 'Expense Report Added',
        description: `The report "${data.title}" has been successfully added.`,
        action: (
          <Button variant="outline" size="sm" asChild>
            <Link href="/expense-report">
              <Eye className="mr-2 h-4 w-4" />
              View List
            </Link>
          </Button>
        ),
      });
      reset(); // Use reset instead of form.reset()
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
        <Link href="/" passHref>
          <Button variant="outline" size="icon">
            <Home className="h-4 w-4" />
            <span className="sr-only">Home</span>
          </Button>
        </Link>
        <Button variant="outline" size="icon" asChild>
          <Link href="/expense-report">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Link>
        </Button>
        <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">
          New Expense Report
        </h1>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="flex items-center justify-between gap-4 mb-8">
                 <div className="flex-1"></div>
                 <div className="flex justify-end gap-2">
                    <Button type="button" variant="secondary" asChild>
                        <Link href="/expense-report">Cancel</Link>
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : null}
                        {isSubmitting ? 'Saving...' : 'Save Report'}
                    </Button>
                </div>
            </div>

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
                    
                    <Dialog open={openClientDialog} onOpenChange={setOpenClientDialog}>
                    <DialogTrigger asChild>
                            <FormItem>
                            <FormLabel>Client (Optional)</FormLabel>
                            <Button variant="outline" className="w-full justify-start font-normal">
                                {selectedClient ? selectedClient.name : "Select Client"}
                            </Button>
                        </FormItem>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Select Client</DialogTitle>
                        </DialogHeader>
                        <Command>
                            <CommandInput placeholder="Search client..." />
                            <CommandList>
                                <CommandEmpty>No client found.</CommandEmpty>
                                <CommandGroup>
                                    {clients.map((client) => (
                                    <CommandItem
                                        key={client.id}
                                        value={client.name}
                                        onSelect={() => {
                                            setValue('clientId', client.id);
                                            setOpenClientDialog(false);
                                        }}
                                    >
                                        <Check className={cn("mr-2 h-4 w-4", selectedClientId === client.id ? "opacity-100" : "opacity-0")} />
                                        {client.name}
                                    </CommandItem>
                                    ))}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </DialogContent>
                    </Dialog>
                    <Dialog open={openEngineerDialog} onOpenChange={setOpenEngineerDialog}>
                    <DialogTrigger asChild>
                            <FormItem>
                            <FormLabel>Engineer</FormLabel>
                            <Button variant="outline" className="w-full justify-start font-normal" disabled={!!authenticatedTechnician}>
                                {selectedEngineer ? `${selectedEngineer.firstName} ${selectedEngineer.lastName || ''}`.trim() : "Select Engineer"}
                            </Button>
                        </FormItem>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Select Engineer</DialogTitle>
                        </DialogHeader>
                        <Command>
                            <CommandInput placeholder="Search engineer..." />
                            <CommandList>
                                <CommandEmpty>No engineer found.</CommandEmpty>
                                <CommandGroup>
                                    {engineers.map((engineer) => (
                                    <CommandItem
                                        key={engineer.id}
                                        value={`${engineer.firstName} ${engineer.lastName || ''}`.trim()}
                                        onSelect={() => {
                                            setValue('engineerId', engineer.id);
                                            setOpenEngineerDialog(false);
                                        }}
                                    >
                                        <Check className={cn("mr-2 h-4 w-4", selectedEngineerId === engineer.id ? "opacity-100" : "opacity-0")} />
                                        {`${engineer.firstName} ${engineer.lastName || ''}`.trim()}
                                    </CommandItem>
                                    ))}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </DialogContent>
                    </Dialog>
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
                        {selectedEngineer && (
                            <div className="pt-2 text-right text-sm">
                                <p className="font-medium leading-none">
                                    {selectedEngineer.firstName} {selectedEngineer.lastName || ''}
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
                 <CardHeader className='flex-row items-center justify-between'>
                    <div>
                        <CardTitle>Transactions</CardTitle>
                        <CardDescription>
                            Add transactions or import from a file.
                        </CardDescription>
                    </div>
                    <div className='flex gap-2'>
                         <input
                            type="file"
                            ref={pdfFileInputRef}
                            className="hidden"
                            accept="application/pdf"
                            onChange={handlePdfImport}
                        />
                         <Button type="button" variant="outline" onClick={() => pdfFileInputRef.current?.click()} disabled={isImporting}>
                             {isImporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileText className="mr-2 h-4 w-4" />}
                            Import from PDF
                        </Button>
                        <input
                            type="file"
                            ref={excelFileInputRef}
                            className="hidden"
                            accept=".xlsx, .xls"
                            onChange={handleExcelImport}
                        />
                        <Button type="button" onClick={() => excelFileInputRef.current?.click()} disabled={isImporting}>
                             {isImporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UploadCloud className="mr-2 h-4 w-4" />}
                            Import from Excel
                        </Button>
                    </div>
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
                                            No transactions yet. Add one or import from a file.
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
                                            <Dialog open={openCurrencyDialog[index]} onOpenChange={(isOpen) => setOpenCurrencyDialog(prev => ({...prev, [index]: isOpen}))}>
                                                <DialogTrigger asChild>
                                                    <Button variant="outline" className="w-full justify-start font-normal">
                                                        {getCurrencyLabel(transactionValues[index]?.currency) || "Select Currency"}
                                                    </Button>
                                                </DialogTrigger>
                                                <DialogContent>
                                                    <DialogHeader><DialogTitle>Select Currency</DialogTitle></DialogHeader>
                                                    <Command>
                                                        <CommandInput placeholder="Search currency..." />
                                                        <CommandList>
                                                            <CommandEmpty>No currency found.</CommandEmpty>
                                                            <CommandGroup>
                                                                {currencies.map((curr) => (
                                                                <CommandItem
                                                                    key={curr.value}
                                                                    value={curr.label}
                                                                    onSelect={() => {
                                                                        setValue(`transactions.${index}.currency`, curr.value);
                                                                        setOpenCurrencyDialog(prev => ({...prev, [index]: false}));
                                                                    }}
                                                                >
                                                                    <Check className={cn("mr-2 h-4 w-4", transactionValues[index]?.currency === curr.value ? "opacity-100" : "opacity-0")} />
                                                                    {curr.label}
                                                                </CommandItem>
                                                                ))}
                                                            </CommandGroup>
                                                        </CommandList>
                                                    </Command>
                                                </DialogContent>
                                            </Dialog>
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

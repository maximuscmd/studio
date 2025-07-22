
'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useForm, useFieldArray, FormProvider } from 'react-hook-form';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Loader2, Eye, Calendar as CalendarIcon, Check, PlusCircle, Trash2 } from 'lucide-react';
import { useClients } from '@/contexts/client-context';
import { useEngineers } from '@/contexts/engineer-context';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { expenseReportFormSchema, type ExpenseReportFormValues } from '@/lib/schema';
import { useExpenseReports } from '@/contexts/expense-report-context';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';


const categories = [
  { id: 'cat-01', name: 'Transport' },
  { id: 'cat-02', name: 'Meal' },
  { id: 'cat-03', name: 'Accommodation' },
  { id: 'cat-04', name: 'Entertainment' },
  { id: 'cat-05', name: 'Raw Material' },
  { id: 'cat-06', name: 'Salary' },
  { id: 'cat-07', name: 'Operational' },
  { id: 'cat-08', name: 'Other' },
];

const currencies = [
    { value: 'IDR', label: 'IDR - Indonesian Rupiah' },
    { value: 'USD', label: 'USD - US Dollar' },
    { value: 'EUR', label: 'EUR - Euro' },
    { value: 'JPY', label: 'JPY - Japanese Yen' },
    { value: 'GBP', label: 'GBP - British Pound' },
];

const defaultTransaction = {
    title: '',
    amount: 0,
    type: 'expense' as const,
    date: new Date(),
    categoryId: '',
    currency: 'IDR',
};


export default function EditExpenseReportPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const { clients, loading: clientsLoading } = useClients();
  const { engineers, loading: engineersLoading } = useEngineers();
  const { reports, getReportById, updateReport, loading: reportsLoading } = useExpenseReports();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [openClientDialog, setOpenClientDialog] = useState(false);
  const [openEngineerDialog, setOpenEngineerDialog] = useState(false);
  const [isFormReady, setIsFormReady] = useState(false);
  
  const reportId = params.id as string;
  const loading = reportsLoading || clientsLoading || engineersLoading;

  const form = useForm<ExpenseReportFormValues>({
    resolver: zodResolver(expenseReportFormSchema),
    defaultValues: {
      title: '',
      clientId: '',
      engineerId: '',
      transactions: [],
    }
  });

  const { watch, setValue, control, reset } = form;

  useEffect(() => {
    if (!loading && reportId) {
      const reportData = getReportById(reportId);
      if (reportData) {
        reset({
            ...reportData,
            transactions: reportData.transactions.map(t => ({...t, date: new Date(t.date)}))
        });
        setIsFormReady(true);
      } else {
        if (!reportsLoading) { // Prevent toast on initial load before reports are fetched
            toast({ title: 'Error', description: 'Report not found.', variant: 'destructive' });
            router.push('/expense-report');
        }
      }
    }
  }, [loading, reportId, getReportById, reset, toast, router, reports, reportsLoading]);


  const selectedClientId = watch('clientId');
  const selectedEngineerId = watch('engineerId');
  
  const selectedClient = clients.find(c => c.id === selectedClientId);
  const selectedEngineer = engineers.find(e => e.id === selectedEngineerId);
  
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "transactions",
  });

  const onSubmit = async (data: ExpenseReportFormValues) => {
    setIsSubmitting(true);
    try {
      await updateReport(reportId, data);
      toast({
        title: 'Expense Report Updated',
        description: `The report "${data.title}" has been successfully updated.`,
        action: (
          <Button variant="outline" size="sm" asChild>
            <Link href="/expense-report">
              <Eye className="mr-2 h-4 w-4" />
              View List
            </Link>
          </Button>
        ),
      });
      router.push('/expense-report');
    } catch (error) {
      toast({
        title: 'Error Updating Report',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
      console.error('Error updating report: ', error);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  if (loading || !isFormReady) {
    return (
      <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center gap-4 mb-8">
            <Skeleton className="h-10 w-10 rounded-md" />
            <Skeleton className="h-8 w-64" />
        </div>
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
          </CardHeader>
          <CardContent className="space-y-4 mt-6">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
          </CardContent>
          <CardFooter>
            <Skeleton className="h-10 w-full" />
          </CardFooter>
        </Card>
      </main>
    );
  }

  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="outline" size="icon" asChild>
          <Link href="/expense-report">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Link>
        </Button>
        <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">
          Edit Expense Report
        </h1>
      </div>
      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card className="max-w-4xl mx-auto">
            <CardHeader>
              <CardTitle>Report Details</CardTitle>
              <CardDescription>
                Update the details for the expense report.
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
                          <FormLabel>Engineer (Optional)</FormLabel>
                          <Button variant="outline" className="w-full justify-start font-normal">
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
              </div>

               <div className="space-y-4 rounded-md border p-4">
                    <h3 className="text-lg font-medium">Transactions</h3>
                     <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="min-w-[200px]">Description</TableHead>
                                    <TableHead className="min-w-[180px]">Date</TableHead>
                                    <TableHead className="min-w-[120px]">Type</TableHead>
                                    <TableHead className="min-w-[150px]">Category</TableHead>
                                    <TableHead className="min-w-[120px]">Amount</TableHead>
                                    <TableHead className="min-w-[120px]">Currency</TableHead>
                                    <TableHead></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {fields.map((field, index) => (
                                    <TableRow key={field.id}>
                                        <TableCell>
                                            <FormField
                                                control={control}
                                                name={`transactions.${index}.title`}
                                                render={({ field }) => (
                                                    <FormItem><FormControl><Input placeholder="e.g. Lunch" {...field} /></FormControl><FormMessage /></FormItem>
                                                )}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <FormField
                                                control={control}
                                                name={`transactions.${index}.date`}
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <Popover>
                                                            <PopoverTrigger asChild>
                                                            <FormControl>
                                                                <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
                                                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                                                    {field.value ? format(new Date(field.value), "PPP") : <span>Pick a date</span>}
                                                                </Button>
                                                            </FormControl>
                                                            </PopoverTrigger>
                                                            <PopoverContent className="w-auto p-0" align="start">
                                                                <Calendar mode="single" selected={field.value ? new Date(field.value) : undefined} onSelect={field.onChange} initialFocus />
                                                            </PopoverContent>
                                                        </Popover>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <FormField
                                                control={control}
                                                name={`transactions.${index}.type`}
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                            <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                                                            <SelectContent>
                                                                <SelectItem value="income">Income</SelectItem>
                                                                <SelectItem value="expense">Expense</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <FormField
                                                control={control}
                                                name={`transactions.${index}.categoryId`}
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                            <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                                                            <SelectContent>
                                                                {categories.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}
                                                            </SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <FormField
                                                control={control}
                                                name={`transactions.${index}.amount`}
                                                render={({ field }) => (
                                                    <FormItem><FormControl><Input type="number" placeholder="0" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || 0)}/></FormControl><FormMessage /></FormItem>
                                                )}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <FormField
                                                control={control}
                                                name={`transactions.${index}.currency`}
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                            <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                                                            <SelectContent>
                                                                {currencies.map(curr => <SelectItem key={curr.value} value={curr.value}>{curr.value}</SelectItem>)}
                                                            </SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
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
                    <Button type="button" variant="outline" size="sm" onClick={() => append(defaultTransaction)}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Add Transaction
                    </Button>
               </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
               <Button type="button" variant="secondary" asChild>
                  <Link href="/expense-report">Cancel</Link>
                </Button>
              <Button type="submit" disabled={isSubmitting} className="">
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </FormProvider>
    </main>
  );
}


'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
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
import { ArrowLeft, Loader2, Eye, Check, PlusCircle, Trash2, Pencil } from 'lucide-react';
import { useClients } from '@/contexts/client-context';
import { useEngineers } from '@/contexts/engineer-context';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn, formatCurrency, safeFormatDate } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { expenseReportFormSchema, type ExpenseReportFormValues, type Transaction } from '@/lib/schema';
import { useExpenseReports } from '@/contexts/expense-report-context';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TransactionDialog } from '@/components/transaction-dialog';
import { Badge } from '@/components/ui/badge';
import { getCategoryName } from '@/lib/categories';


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
  const [isTransactionDialogOpen, setTransactionDialogOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<{data: Partial<Transaction>, index: number} | null>(null);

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

  const { watch, setValue, control, reset, getValues, trigger } = form;
  const transactions = watch('transactions');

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
  
  const handleSaveTransaction = (transaction: Transaction, index: number | null) => {
    const currentTransactions = getValues('transactions') || [];
    if (index !== null) {
      currentTransactions[index] = transaction;
      setValue('transactions', currentTransactions);
    } else {
      setValue('transactions', [...currentTransactions, transaction]);
    }
    trigger('transactions');
    setTransactionDialogOpen(false);
  };
  
  const handleEditTransaction = (index: number) => {
    setEditingTransaction({ data: transactions[index], index });
    setTransactionDialogOpen(true);
  };
  
  const handleAddNewTransaction = () => {
    setEditingTransaction(null);
    setTransactionDialogOpen(true);
  };

  const handleDeleteTransaction = (index: number) => {
    const currentTransactions = getValues('transactions');
    currentTransactions.splice(index, 1);
    setValue('transactions', currentTransactions);
    trigger('transactions');
  };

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
    <>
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
      <Form {...form}>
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
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-medium">Transactions</h3>
                        <Button type="button" variant="outline" size="sm" onClick={handleAddNewTransaction}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Add Transaction
                        </Button>
                    </div>
                     <div className="overflow-x-auto border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Category</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead className="w-[100px]"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {transactions && transactions.length > 0 ? (
                                    transactions.map((tx, index) => (
                                        <TableRow key={index}>
                                            <TableCell className="font-medium">{tx.title}</TableCell>
                                            <TableCell>{safeFormatDate(tx.date)}</TableCell>
                                            <TableCell>{getCategoryName(tx.categoryId)}</TableCell>
                                            <TableCell>
                                                <Badge variant={tx.type === 'income' ? 'secondary' : 'destructive'} className="capitalize">{tx.type}</Badge>
                                            </TableCell>
                                            <TableCell className="text-right">{formatCurrency(tx.amount, tx.currency)}</TableCell>
                                            <TableCell className="text-right">
                                                <Button type="button" variant="ghost" size="icon" onClick={() => handleEditTransaction(index)}><Pencil className="h-4 w-4"/></Button>
                                                <Button type="button" variant="ghost" size="icon" onClick={() => handleDeleteTransaction(index)}><Trash2 className="h-4 w-4 text-destructive"/></Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center h-24 text-muted-foreground">
                                            No transactions have been added.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                     <FormField
                        control={form.control}
                        name="transactions"
                        render={({ fieldState }) => (
                            <FormMessage>{fieldState.error?.message}</FormMessage>
                        )}
                        />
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
      </Form>
    </main>
    <TransactionDialog
        isOpen={isTransactionDialogOpen}
        onClose={() => setTransactionDialogOpen(false)}
        onSave={handleSaveTransaction}
        transaction={editingTransaction?.data}
        transactionIndex={editingTransaction?.index}
      />
    </>
  );
}

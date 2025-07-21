
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { transactionSchema, type TransactionFormData, type Transaction } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, CalendarIcon, Loader2, Check, Home } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useTransactions } from '@/contexts/transaction-context';
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { useClients } from '@/contexts/client-context';
import { Skeleton } from '@/components/ui/skeleton';
import { DialogHeader } from '@/components/ui/dialog';

const categories = [
  { value: 'Salary', label: 'Salary' },
  { value: 'Freelance', label: 'Freelance' },
  { value: 'Investment', label: 'Investment' },
  { value: 'Food & Drink', label: 'Food & Drink' },
  { value: 'Shopping', label: 'Shopping' },
  { value: 'Transportation', label: 'Transportation' },
  { value: 'Bills & Fees', label: 'Bills & Fees' },
  { value: 'Entertainment', label: 'Entertainment' },
  { value: 'Health', label: 'Health' },
  { value: 'Other', label: 'Other' },
];

export default function EditTransactionPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const { transactions, updateTransaction, loading: transactionsLoading } = useTransactions();
  const { clients } = useClients();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isClientDialogOpen, setIsClientDialogOpen] = useState(false);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const transactionId = Array.isArray(params.id) ? params.id[0] : params.id;

  const form = useForm<TransactionFormData>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      title: '',
      amount: 0,
      type: 'expense',
      date: new Date(),
      category: '',
      clientId: undefined,
      clientName: undefined,
      currency: 'USD',
    },
  });

  useEffect(() => {
    if (transactionsLoading) {
      setLoading(true);
      return;
    }
    const transaction = transactions.find(t => t.id === transactionId);
    if (transaction) {
      form.reset({
        ...transaction,
        date: new Date(transaction.date)
      });
    }
    setLoading(false);
  }, [transactionId, transactions, form, transactionsLoading]);
  
  const onSubmit = async (data: TransactionFormData) => {
    if (!transactionId) return;
    setIsSubmitting(true);
    try {
      await updateTransaction(transactionId, data);
      toast({
        title: 'Transaction Updated',
        description: `Your ${data.type} of ${data.amount} has been updated.`,
      });
      router.push('/expense-report');
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update transaction.',
        variant: 'destructive',
      });
      console.error("Error updating transaction: ", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedClientId = form.watch('clientId');
  const selectedCategory = form.watch('category');

  if (loading) {
     return (
      <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center gap-4 mb-8">
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-8 w-64" />
        </div>
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-72" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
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
    <CommandDialog open={isClientDialogOpen} onOpenChange={setIsClientDialogOpen}>
        <DialogHeader>
          <CardTitle>Select Client</CardTitle>
          <CardDescription>Search for and select a client for this transaction.</CardDescription>
        </DialogHeader>
        <CommandInput placeholder="Search for a client..." />
        <CommandList>
            <CommandEmpty>No client found.</CommandEmpty>
            <CommandGroup>
            {clients.map((client) => (
                <CommandItem
                key={client.id}
                value={client.name}
                onSelect={() => {
                    form.setValue('clientId', client.id);
                    form.setValue('clientName', client.name);
                    setIsClientDialogOpen(false);
                }}
                >
                <Check className={cn("mr-2 h-4 w-4", selectedClientId === client.id ? "opacity-100" : "opacity-0")} />
                {client.name}
                </CommandItem>
            ))}
            </CommandGroup>
        </CommandList>
    </CommandDialog>

    <CommandDialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
         <DialogHeader>
          <CardTitle>Select Category</CardTitle>
          <CardDescription>Search for and select a category for this transaction.</CardDescription>
        </DialogHeader>
        <CommandInput placeholder="Search for a category..." />
        <CommandList>
            <CommandEmpty>No category found.</CommandEmpty>
            <CommandGroup>
            {categories.map((category) => (
                <CommandItem
                key={category.value}
                value={category.label}
                onSelect={() => {
                    form.setValue('category', category.value);
                    setIsCategoryDialogOpen(false);
                }}
                >
                <Check className={cn("mr-2 h-4 w-4", selectedCategory === category.value ? "opacity-100" : "opacity-0")} />
                {category.label}
                </CommandItem>
            ))}
            </CommandGroup>
        </CommandList>
    </CommandDialog>

    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="outline" size="icon" asChild>
            <Link href="/expense-report">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back</span>
            </Link>
        </Button>
        <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Edit Transaction</h1>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>Transaction Details</CardTitle>
              <CardDescription>Update the details of your transaction.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                        <FormItem className="space-y-3">
                        <FormLabel>Transaction Type</FormLabel>
                        <FormControl>
                            <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="flex space-x-4"
                            >
                            <FormItem className="flex items-center space-x-2">
                                <FormControl>
                                <RadioGroupItem value="income" />
                                </FormControl>
                                <FormLabel className="font-normal">Income</FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-2">
                                <FormControl>
                                <RadioGroupItem value="expense" />
                                </FormControl>
                                <FormLabel className="font-normal">Expense</FormLabel>
                            </FormItem>
                            </RadioGroup>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Title</FormLabel>
                            <FormControl>
                                <Input placeholder="e.g. Project Payment, Office Lunch" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                 <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="amount"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Amount</FormLabel>
                                <FormControl>
                                    <Input 
                                      type="number" 
                                      placeholder="0.00" 
                                      {...field} 
                                      onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="currency"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Currency</FormLabel>
                                <FormControl>
                                    <Input placeholder="e.g. USD" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                 <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="category"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                                <FormLabel>Category</FormLabel>
                                <Button
                                    variant="outline"
                                    type="button"
                                    className="w-full justify-start text-left font-normal"
                                    onClick={() => setIsCategoryDialogOpen(true)}
                                >
                                    {field.value ? field.value : "Select a category"}
                                </Button>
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
                                    className={cn("w-full pl-3 text-left font-normal",!field.value && "text-muted-foreground")}
                                >
                                    {field.value ? (format(new Date(field.value), "PPP")) : (<span>Pick a date</span>)}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                                </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                    mode="single"
                                    selected={field.value ? new Date(field.value) : undefined}
                                    onSelect={field.onChange}
                                    disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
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
                    name="clientName"
                    render={({ field }) => (
                        <FormItem className="flex flex-col">
                            <FormLabel>Client (Optional)</FormLabel>
                            <Button
                                variant="outline"
                                type="button"
                                className="w-full justify-start text-left font-normal"
                                onClick={() => setIsClientDialogOpen(true)}
                            >
                                {field.value ? field.value : "Select a client"}
                            </Button>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
              <Button type="button" variant="secondary" asChild>
                <Link href="/expense-report">Cancel</Link>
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
    </>
  );
}

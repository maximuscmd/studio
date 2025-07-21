
'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Home, CalendarIcon, Loader2, ChevronsUpDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { transactionSchema } from '@/lib/schema';
import { useClients } from '@/contexts/client-context';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';


type TransactionFormValues = z.infer<typeof transactionSchema>;

const categories = [
  { value: 'transport', label: 'Transport' },
  { value: 'food', label: 'Food & Dining' },
  { value: 'bills', label: 'Bills & Utilities' },
  { value: 'materials', label: 'Materials & Supplies' },
  { value: 'salary', label: 'Salary' },
  { value: 'freelance', label: 'Freelance Project' },
  { value: 'other', label: 'Other' },
];

export default function NewExpensePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { clients } = useClients();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isClientDialogOpen, setIsClientDialogOpen] = useState(false);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  
  const defaultCurrency = searchParams.get('currency') || 'USD';

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: 'expense',
      date: new Date(),
      amount: 0,
      category: '',
      description: '',
      clientName: '',
      currency: defaultCurrency,
    },
  });

  const onSubmit = async (data: TransactionFormValues) => {
    setIsSubmitting(true);
    // In a real app, you would save this data to a context or backend.
    console.log(data);
    
    toast({
      title: 'Transaction Added',
      description: `A new ${data.type} of ${data.currency} ${data.amount} has been recorded.`,
    });

    // Simulate async operation
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setIsSubmitting(false);
    form.reset();
    router.push('/expense-report');
  };
  
  return (
    <main className="flex-1 p-6 md:p-8">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="outline" size="icon" asChild>
          <Link href="/expense-report">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Link>
        </Button>
        <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">New Transaction</h1>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>Add Transaction</CardTitle>
              <CardDescription>Record a new income or expense.</CardDescription>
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
                        defaultValue={field.value}
                        className="flex flex-col space-y-1"
                      >
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="income" />
                          </FormControl>
                          <FormLabel className="font-normal">Income</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                                "w-full pl-3 text-left font-normal",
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
                            disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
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
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount ({form.watch('currency')})</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" placeholder="0.00" {...field} onChange={e => field.onChange(parseFloat(e.target.value))} />
                      </FormControl>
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
                       <Dialog open={isClientDialogOpen} onOpenChange={setIsClientDialogOpen}>
                          <DialogTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                className={cn(
                                  "w-full justify-between",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value
                                  ? clients.find(
                                      (client) => client.name === field.value
                                    )?.name
                                  : "Select client"}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </FormControl>
                          </DialogTrigger>
                          <DialogContent className="p-0">
                               <Command>
                                  <DialogHeader className="p-4 pb-0">
                                      <DialogTitle>Select Client</DialogTitle>
                                  </DialogHeader>
                                  <CommandInput placeholder="Search client..." className="h-9" />
                                  <CommandList>
                                      <CommandEmpty>No client found.</CommandEmpty>
                                      <CommandGroup>
                                          <ScrollArea className="h-72">
                                          {clients.map((client) => (
                                              <CommandItem
                                              value={client.name}
                                              key={client.id}
                                              onSelect={() => {
                                                  form.setValue("clientName", client.name)
                                                  setIsClientDialogOpen(false)
                                              }}
                                              >
                                              <Check
                                                  className={cn(
                                                  "mr-2 h-4 w-4",
                                                  client.name === field.value
                                                      ? "opacity-100"
                                                      : "opacity-0"
                                                  )}
                                              />
                                              {client.name}
                                              </CommandItem>
                                          ))}
                                          </ScrollArea>
                                      </CommandGroup>
                                  </CommandList>
                              </Command>
                          </DialogContent>
                       </Dialog>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Category</FormLabel>
                       <Dialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
                          <DialogTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                className={cn(
                                  "w-full justify-between",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value
                                  ? categories.find(
                                      (cat) => cat.value === field.value
                                    )?.label
                                  : "Select category"}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </FormControl>
                          </DialogTrigger>
                          <DialogContent className="p-0">
                               <Command>
                                  <DialogHeader className="p-4 pb-0">
                                      <DialogTitle>Select Category</DialogTitle>
                                  </DialogHeader>
                                  <CommandInput placeholder="Search category..." className="h-9" />
                                  <CommandList>
                                      <CommandEmpty>No category found.</CommandEmpty>
                                      <CommandGroup>
                                          {categories.map((cat) => (
                                              <CommandItem
                                              value={cat.label}
                                              key={cat.value}
                                              onSelect={() => {
                                                  form.setValue("category", cat.value)
                                                  setIsCategoryDialogOpen(false)
                                              }}
                                              >
                                              <Check
                                                  className={cn(
                                                  "mr-2 h-4 w-4",
                                                  cat.value === field.value
                                                      ? "opacity-100"
                                                      : "opacity-0"
                                                  )}
                                              />
                                              {cat.label}
                                              </CommandItem>
                                          ))}
                                      </CommandGroup>
                                  </CommandList>
                              </Command>
                          </DialogContent>
                       </Dialog>
                      <FormMessage />
                    </FormItem>
                  )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., Lunch with client"
                        className="resize-none"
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
                <Link href="/expense-report">Cancel</Link>
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSubmitting ? 'Saving...' : 'Save Transaction'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </main>
  );
}

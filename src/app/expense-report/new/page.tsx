
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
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
import { ArrowLeft, Home, Loader2, Eye, Calendar as CalendarIcon, Check } from 'lucide-react';
import { useClients } from '@/contexts/client-context';
import { useEngineers } from '@/contexts/engineer-context';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const transactionFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  amount: z.number().positive('Amount must be positive'),
  type: z.enum(['income', 'expense']),
  date: z.date(),
  clientId: z.string().optional(),
  engineerId: z.string().optional(),
  categoryId: z.string().min(1, 'Category is required'),
  currency: z.string().min(1, 'Currency is required'),
});

type TransactionFormValues = z.infer<typeof transactionFormSchema>;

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

export default function NewTransactionPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { clients } = useClients();
  const { engineers } = useEngineers();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [openClientDialog, setOpenClientDialog] = useState(false);
  const [openEngineerDialog, setOpenEngineerDialog] = useState(false);
  const [openCategoryDialog, setOpenCategoryDialog] = useState(false);
  const [openCurrencyDialog, setOpenCurrencyDialog] = useState(false);

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      title: '',
      amount: 0,
      type: 'expense',
      date: new Date(),
      clientId: '',
      engineerId: '',
      categoryId: '',
      currency: 'IDR',
    },
  });

  const { watch, setValue } = form;
  const selectedClientId = watch('clientId');
  const selectedEngineerId = watch('engineerId');
  const selectedCategoryId = watch('categoryId');
  const selectedCurrency = watch('currency');
  
  const selectedClient = clients.find(c => c.id === selectedClientId);
  const selectedEngineer = engineers.find(e => e.id === selectedEngineerId);
  const selectedCategory = categories.find(c => c.id === selectedCategoryId);

  const onSubmit = async (data: TransactionFormValues) => {
    setIsSubmitting(true);
    try {
      // Here you would typically add the transaction to your state management
      console.log('New transaction data:', data);
      toast({
        title: 'Transaction Added',
        description: `The transaction "${data.title}" has been successfully added.`,
        action: (
          <Button variant="outline" size="sm" asChild>
            <Link href="/expense-report">
              <Eye className="mr-2 h-4 w-4" />
              View List
            </Link>
          </Button>
        ),
      });
      form.reset();
      router.push('/expense-report');
    } catch (error) {
      toast({
        title: 'Error Adding Transaction',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
      console.error('Error adding transaction: ', error);
    } finally {
      setIsSubmitting(false);
    }
  };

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
          <Link href="/expense-report">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Link>
        </Button>
        <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">
          New Transaction
        </h1>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>Transaction Details</CardTitle>
              <CardDescription>
                Fill in the details for the new transaction.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4 rounded-md border p-4">
                <h3 className="text-lg font-medium">Transaction Details</h3>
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
                <h3 className="text-lg font-medium">Financial Details</h3>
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Type</FormLabel>
                        <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                        >
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            <SelectItem value="income">Income</SelectItem>
                            <SelectItem value="expense">Expense</SelectItem>
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <Dialog open={openCategoryDialog} onOpenChange={setOpenCategoryDialog}>
                        <DialogTrigger asChild>
                            <FormItem>
                                <FormLabel>Category</FormLabel>
                                <Button variant="outline" className="w-full justify-start font-normal">
                                    {selectedCategory ? selectedCategory.name : "Select Category"}
                                </Button>
                            </FormItem>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Select Category</DialogTitle>
                            </DialogHeader>
                            <Command>
                                <CommandInput placeholder="Search category..." />
                                <CommandList>
                                    <CommandEmpty>No category found.</CommandEmpty>
                                    <CommandGroup>
                                        {categories.map((category) => (
                                        <CommandItem
                                            key={category.id}
                                            value={category.name}
                                            onSelect={() => {
                                                setValue('categoryId', category.id);
                                                setOpenCategoryDialog(false);
                                            }}
                                        >
                                            <Check className={cn("mr-2 h-4 w-4", selectedCategoryId === category.id ? "opacity-100" : "opacity-0")} />
                                            {category.name}
                                        </CommandItem>
                                        ))}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </DialogContent>
                    </Dialog>
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                        control={form.control}
                        name="amount"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Amount</FormLabel>
                            <FormControl>
                            <Input type="number" placeholder="0" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <Dialog open={openCurrencyDialog} onOpenChange={setOpenCurrencyDialog}>
                        <DialogTrigger asChild>
                            <FormItem>
                                <FormLabel>Currency</FormLabel>
                                <Button variant="outline" className="w-full justify-start font-normal">
                                    {selectedCurrency}
                                </Button>
                            </FormItem>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Select Currency</DialogTitle>
                            </DialogHeader>
                            <Command>
                                <CommandInput placeholder="Search currency..." />
                                <CommandList>
                                    <CommandEmpty>No currency found.</CommandEmpty>
                                    <CommandGroup>
                                        {currencies.map((currency) => (
                                        <CommandItem
                                            key={currency.value}
                                            value={currency.label}
                                            onSelect={() => {
                                                setValue('currency', currency.value);
                                                setOpenCurrencyDialog(false);
                                            }}
                                        >
                                            <Check className={cn("mr-2 h-4 w-4", selectedCurrency === currency.value ? "opacity-100" : "opacity-0")} />
                                            {currency.label}
                                        </CommandItem>
                                        ))}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </DialogContent>
                    </Dialog>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  'Save'
                )}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </main>
  );
}

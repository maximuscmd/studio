
'use client';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Home, PlusCircle, DollarSign, Euro, JapaneseYen, Landmark, ChevronsUpDown, Check, Calendar, ArrowRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import type { Transaction } from '@/lib/schema';
import { format } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Command, CommandEmpty, CommandInput, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const currencySymbols: { [key: string]: React.ReactNode } = {
    USD: <DollarSign className="h-4 w-4 text-muted-foreground"/>,
    EUR: <Euro className="h-4 w-4 text-muted-foreground"/>,
    JPY: <JapaneseYen className="h-4 w-4 text-muted-foreground"/>,
    IDR: <Landmark className="h-4 w-4 text-muted-foreground"/>,
};

const dummyExpenseJobs = [
    {
        id: 'job-001',
        title: 'Office Renovation Project',
        client: 'Acme Inc.',
        totalCost: 15250.75,
        currency: 'USD',
        startDate: new Date('2023-10-01'),
        endDate: new Date('2023-11-15'),
        status: 'Completed'
    },
    {
        id: 'job-002',
        title: 'New Website Development',
        client: 'Stark Industries',
        totalCost: 8500.00,
        currency: 'USD',
        startDate: new Date('2023-11-01'),
        endDate: new Date('2024-01-31'),
        status: 'In Progress'
    },
    {
        id: 'job-003',
        title: 'Marketing Campaign Q4',
        client: 'Wayne Enterprises',
        totalCost: 12300.50,
        currency: 'USD',
        startDate: new Date('2023-10-01'),
        endDate: new Date('2023-12-31'),
        status: 'Completed'
    },
     {
        id: 'job-004',
        title: 'Server Migration',
        client: 'Cyberdyne Systems',
        totalCost: 5400.00,
        currency: 'USD',
        startDate: new Date('2024-01-10'),
        endDate: new Date('2024-01-25'),
        status: 'Completed'
    },
    {
        id: 'job-005',
        title: 'Mobile App - Phase 2',
        client: 'Oscorp',
        totalCost: 25000.00,
        currency: 'USD',
        startDate: new Date('2024-02-01'),
        endDate: new Date(),
        status: 'In Progress'
    }
];

const JobReportsTab = () => {
    const getStatusVariant = (status: string) => {
        switch(status.toLowerCase()) {
            case 'completed':
                return 'default';
            case 'in progress':
                return 'secondary';
            case 'on hold':
                return 'destructive';
            default:
                return 'outline';
        }
    }
    return (
        <Card>
            <CardHeader>
                <CardTitle>Job Reports</CardTitle>
                <CardDescription>Overview of costs associated with each job or project.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {dummyExpenseJobs.map((job) => (
                <Card key={job.id} className="flex flex-col">
                    <CardHeader>
                        <CardTitle className="text-lg">{job.title}</CardTitle>
                        <CardDescription>{job.client}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-grow space-y-4">
                        <div className="flex items-center text-2xl font-bold">
                            <DollarSign className="h-6 w-6 text-muted-foreground" />
                            <span>{job.totalCost.toLocaleString()}</span>
                        </div>
                        <div className="text-sm text-muted-foreground space-y-2">
                            <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                <span>{format(job.startDate, 'PPP')} - {format(job.endDate, 'PPP')}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Badge variant={getStatusVariant(job.status) as any}>{job.status}</Badge>
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button variant="outline" size="sm" className="w-full">
                            View Details
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    </CardFooter>
                </Card>
            ))}
            </CardContent>
        </Card>
    );
};


export default function ExpenseReportPage() {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [currency, setCurrency] = useState('USD');
    const [currencyList, setCurrencyList] = useState<string[]>([]);
    const [isCurrencyDialogOpen, setIsCurrencyDialogOpen] = useState(false);
    const [currencySearchValue, setCurrencySearchValue] = useState('');

    useEffect(() => {
        // Intl.supportedValuesOf is a client-side API
        if (typeof Intl !== 'undefined' && 'supportedValuesOf' in Intl) {
            try {
                const supportedCurrencies = (Intl as any).supportedValuesOf('currency');
                setCurrencyList(Array.from(new Set(supportedCurrencies)).sort() as string[]);
            } catch (e) {
                console.error("Could not get supported currencies, falling back to a default list.", e);
                setCurrencyList(['USD', 'EUR', 'JPY', 'IDR', 'GBP']);
            }
        } else {
             setCurrencyList(['USD', 'EUR', 'JPY', 'IDR', 'GBP']);
        }
    }, []);

    useEffect(() => {
        if (isCurrencyDialogOpen) {
            setCurrencySearchValue(currency);
        }
    }, [isCurrencyDialogOpen, currency]);

    const filteredTransactions = transactions.filter(t => t.currency === currency);

    const totalIncome = filteredTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const totalExpense = filteredTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    const balance = totalIncome - totalExpense;

    return (
        <main className="flex-1 p-6 md:p-8">
            <div className="flex items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                    <Link href="/" passHref>
                        <Button variant="outline" size="icon">
                            <Home className="h-4 w-4" />
                            <span className="sr-only">Home</span>
                        </Button>
                    </Link>
                    <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Expense Report</h1>
                </div>
                 <Dialog open={isCurrencyDialogOpen} onOpenChange={setIsCurrencyDialogOpen}>
                    <DialogTrigger asChild>
                         <Button variant="outline" role="combobox" aria-expanded={isCurrencyDialogOpen} className="w-[150px] justify-between">
                            {currency}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="p-0">
                         <Command value={currencySearchValue} onValueChange={setCurrencySearchValue}>
                            <DialogHeader className="p-4 pb-0">
                                <DialogTitle>Select Currency</DialogTitle>
                            </DialogHeader>
                            <CommandInput placeholder="Search currency..." className="h-9"/>
                            <CommandList>
                                <CommandEmpty>No currency found.</CommandEmpty>
                                <CommandGroup>
                                <ScrollArea className="h-72">
                                  {currencyList.map((code) => (
                                    <CommandItem
                                      key={code}
                                      value={code}
                                      onSelect={(currentValue) => {
                                        setCurrency(currentValue.toUpperCase())
                                        setIsCurrencyDialogOpen(false)
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          currency === code ? "opacity-100" : "opacity-0"
                                        )}
                                      />
                                      {code}
                                    </CommandItem>
                                  ))}
                                  </ScrollArea>
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </DialogContent>
                 </Dialog>
            </div>
            
            <Tabs defaultValue="transactions">
                <TabsList className="mb-4">
                    <TabsTrigger value="transactions">Transactions</TabsTrigger>
                    <TabsTrigger value="job-reports">Job Reports</TabsTrigger>
                </TabsList>
                <TabsContent value="transactions">
                    <>
                        <div className="grid gap-4 md:grid-cols-3 mb-8">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Total Income</CardTitle>
                                    {currencySymbols[currency] || <span className="text-muted-foreground font-bold">{currency}</span>}
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold text-green-600">+{totalIncome.toLocaleString()}</div>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Total Expense</CardTitle>
                                    {currencySymbols[currency] || <span className="text-muted-foreground font-bold">{currency}</span>}
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold text-red-600">-{totalExpense.toLocaleString()}</div>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Balance</CardTitle>
                                    {currencySymbols[currency] || <span className="text-muted-foreground font-bold">{currency}</span>}
                                </CardHeader>
                                <CardContent>
                                    <div className={`text-2xl font-bold ${balance >= 0 ? 'text-foreground' : 'text-destructive'}`}>{balance.toLocaleString()}</div>
                                </CardContent>
                            </Card>
                        </div>

                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle>Transactions ({currency})</CardTitle>
                                        <CardDescription>Manage your expense reports here.</CardDescription>
                                    </div>
                                    <Button asChild>
                                        <Link href={`/expense-report/new?currency=${currency}`}>
                                            <PlusCircle className="mr-2 h-4 w-4" />
                                            New Expense
                                        </Link>
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {filteredTransactions.length === 0 ? (
                                    <div className="text-center py-12">
                                        <p className="text-muted-foreground">No transactions recorded yet for {currency}. Click "New Expense" to get started.</p>
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Date</TableHead>
                                                <TableHead>Description</TableHead>
                                                <TableHead>Category</TableHead>
                                                <TableHead className="text-right">Amount</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {filteredTransactions.map((transaction, index) => (
                                                <TableRow key={transaction.id || index}>
                                                    <TableCell>{format(new Date(transaction.date), 'PPP')}</TableCell>
                                                    <TableCell className="font-medium">{transaction.description}</TableCell>
                                                    <TableCell><Badge variant="outline">{transaction.category}</Badge></TableCell>
                                                    <TableCell className={`text-right font-semibold ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                                                        {transaction.type === 'income' ? '+' : '-'}{transaction.amount.toLocaleString()}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>
                    </>
                </TabsContent>
                <TabsContent value="job-reports">
                    <JobReportsTab />
                </TabsContent>
            </Tabs>
        </main>
    );
}

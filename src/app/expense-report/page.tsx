
'use client';

import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Home, PlusCircle, DollarSign, Euro, JapaneseYen, Landmark, Pencil, Trash2, Eye, Loader2 } from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTransactions } from '@/contexts/transaction-context';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { type Transaction } from '@/lib/schema';
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { DialogHeader } from '@/components/ui/dialog';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

// --- Job Report Card Component ---
const jobReports = [
    { id: 'JOB-001', name: 'Project Alpha', totalCost: 1500, currency: 'USD', status: 'In Progress', date: '2023-10-26' },
    { id: 'JOB-002', name: 'Project Beta', totalCost: 3200, currency: 'EUR', status: 'Completed', date: '2023-09-15' },
    { id: 'JOB-003', name: 'Service Gamma', totalCost: 750, currency: 'USD', status: 'Completed', date: '2023-10-20' },
    { id: 'JOB-004', name: 'Project Delta', totalCost: 5000000, currency: 'IDR', status: 'On Hold', date: '2023-08-01' },
];

const JobReportCard = ({ report }: { report: (typeof jobReports)[0] }) => {
    const statusVariant = {
        'In Progress': 'default',
        'Completed': 'secondary',
        'On Hold': 'destructive',
    } as const;

    return (
        <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>{report.name}</CardTitle>
                        <CardDescription>{report.id}</CardDescription>
                    </div>
                    <Badge variant={statusVariant[report.status as keyof typeof statusVariant] || 'default'}>{report.status}</Badge>
                </div>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">
                    {new Intl.NumberFormat('en-US', { style: 'currency', currency: report.currency }).format(report.totalCost)}
                </div>
                <p className="text-xs text-muted-foreground">
                    Last update: {new Date(report.date).toLocaleDateString()}
                </p>
            </CardContent>
        </Card>
    );
};


// --- Transaction Row Component ---
const TransactionRow = ({ transaction, currency, onDelete }: { transaction: Transaction; currency: string, onDelete: (id: string) => Promise<void> }) => {
    const [isDeleting, setIsDeleting] = useState(false);
    const { toast } = useToast();

    const handleDelete = async () => {
        if(confirm(`Are you sure you want to delete the transaction "${transaction.title}"?`)) {
            setIsDeleting(true);
            try {
                await onDelete(transaction.id);
                toast({ title: "Transaction Deleted", description: `"${transaction.title}" has been deleted.` });
            } catch (error) {
                 toast({ title: "Error", description: "Failed to delete transaction.", variant: 'destructive' });
            } finally {
                setIsDeleting(false);
            }
        }
    }

    return (
         <TableRow key={transaction.id}>
            <TableCell>
                <div className="font-medium">{transaction.title}</div>
                <div className="text-sm text-muted-foreground">{format(new Date(transaction.date), 'PPP')}</div>
            </TableCell>
            <TableCell>
                <Badge 
                    variant={transaction.type === 'income' ? 'secondary' : 'destructive'} 
                    className="capitalize"
                >
                    {transaction.type}
                </Badge>
            </TableCell>
            <TableCell>{transaction.category}</TableCell>
            <TableCell className={`text-right font-medium ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: currency }).format(transaction.amount)}
            </TableCell>
            <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                     <Button variant="ghost" size="icon" asChild>
                        <Link href={`/expense-report/${transaction.id}/edit`}>
                            <Pencil className="h-4 w-4" />
                        </Link>
                    </Button>
                    <Button variant="ghost" size="icon" onClick={handleDelete} disabled={isDeleting}>
                        {isDeleting ? <Loader2 className="h-4 w-4 animate-spin"/> : <Trash2 className="h-4 w-4" />}
                    </Button>
                </div>
            </TableCell>
        </TableRow>
    )
}

// --- Main Page Component ---
export default function ExpenseReportPage() {
    const { transactions, loading, deleteTransaction } = useTransactions();
    const [currency, setCurrency] = useState('USD');
    const [isCurrencyDialogOpen, setIsCurrencyDialogOpen] = useState(false);
    const [currencySearchValue, setCurrencySearchValue] = useState('');
    const [allCurrencies, setAllCurrencies] = useState<string[]>([]);
    
    useEffect(() => {
        // This runs on the client, so `Intl` is available.
        try {
            // @ts-ignore
            const supported = Intl.supportedValuesOf('currency');
            setAllCurrencies(supported);
        } catch (e) {
            console.warn("Intl.supportedValuesOf('currency') is not supported, using a fallback list.");
            setAllCurrencies(['USD', 'EUR', 'JPY', 'GBP', 'AUD', 'CAD', 'CHF', 'CNY', 'INR', 'IDR']);
        }
    }, []);
    
    const currencyIcons: { [key: string]: React.ReactNode } = {
        USD: <DollarSign className="h-6 w-6" />,
        EUR: <Euro className="h-6 w-6" />,
        JPY: <JapaneseYen className="h-6 w-6" />,
        IDR: <Landmark className="h-6 w-6" />
    };

    const { totalIncome, totalExpense, balance } = useMemo(() => {
        let income = 0;
        let expense = 0;
        transactions.forEach(t => {
            if (t.type === 'income') {
                income += t.amount;
            } else {
                expense += t.amount;
            }
        });
        return {
            totalIncome: income,
            totalExpense: expense,
            balance: income - expense,
        };
    }, [transactions]);
    
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
    }

    return (
        <>
         <CommandDialog open={isCurrencyDialogOpen} onOpenChange={setIsCurrencyDialogOpen}>
            <DialogHeader>
                <CardTitle>Select Currency</CardTitle>
                <CardDescription>Search for and select a currency.</CardDescription>
            </DialogHeader>
            <CommandInput 
                placeholder="Search for a currency..." 
                value={currencySearchValue}
                onValueChange={setCurrencySearchValue}
            />
            <CommandList>
                <CommandEmpty>No currency found.</CommandEmpty>
                <CommandGroup>
                {allCurrencies.filter(c => c.toLowerCase().includes(currencySearchValue.toLowerCase())).map((c) => (
                    <CommandItem
                    key={c}
                    value={c}
                    onSelect={(currentValue) => {
                        setCurrency(currentValue.toUpperCase());
                        setIsCurrencyDialogOpen(false);
                    }}
                    >
                    <Check className={cn("mr-2 h-4 w-4", currency === c ? "opacity-100" : "opacity-0")} />
                    {c}
                    </CommandItem>
                ))}
                </CommandGroup>
            </CommandList>
        </CommandDialog>
        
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
                 <Button onClick={() => {
                    setCurrencySearchValue(currency);
                    setIsCurrencyDialogOpen(true);
                 }}>
                    {currency}
                </Button>
            </div>

            <Tabs defaultValue="transactions">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="transactions">Transactions</TabsTrigger>
                    <TabsTrigger value="job-reports">Job Reports</TabsTrigger>
                </TabsList>
                <TabsContent value="transactions">
                    <Card>
                        <CardHeader>
                            <CardTitle>Financial Overview</CardTitle>
                            <CardDescription>A summary of your income, expenses, and current balance in {currency}.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-8">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Income</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-2xl font-bold text-green-600">{formatCurrency(totalIncome)}</p>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Expense</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-2xl font-bold text-red-600">{formatCurrency(totalExpense)}</p>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-sm font-medium text-muted-foreground">Balance</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-2xl font-bold">{formatCurrency(balance)}</p>
                                    </CardContent>
                                </Card>
                            </div>

                             <Card>
                                <CardHeader>
                                    <div className="flex justify-between items-center">
                                        <div>
                                            <CardTitle>Recent Transactions</CardTitle>
                                            <CardDescription>Your latest financial activities.</CardDescription>
                                        </div>
                                        <Button asChild>
                                            <Link href="/expense-report/new">
                                                <PlusCircle className="mr-2 h-4 w-4" />
                                                New Transaction
                                            </Link>
                                        </Button>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Title</TableHead>
                                                <TableHead>Type</TableHead>
                                                <TableHead>Category</TableHead>
                                                <TableHead className="text-right">Amount</TableHead>
                                                <TableHead className="text-right">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                           {loading ? (
                                                <TableRow>
                                                    <TableCell colSpan={5} className="text-center">Loading transactions...</TableCell>
                                                </TableRow>
                                           ) : transactions.length > 0 ? (
                                                transactions.map(t => <TransactionRow key={t.id} transaction={t} currency={currency} onDelete={deleteTransaction} />)
                                            ) : (
                                                <TableRow>
                                                    <TableCell colSpan={5} className="text-center">No transactions yet.</TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="job-reports">
                    <Card>
                        <CardHeader>
                            <CardTitle>Job Expense Overview</CardTitle>
                            <CardDescription>Summary of expenses categorized by job or project.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {jobReports.map(report => (
                                    <JobReportCard key={report.id} report={report} />
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </main>
        </>
    );
}



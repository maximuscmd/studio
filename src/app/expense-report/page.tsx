
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Home, PlusCircle, Eye, Pencil, Trash2, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

// --- Job Report Type ---
type JobReport = {
    id: string;
    name: string;
    totalCost: number;
    currency: string;
    status: 'In Progress' | 'Completed' | 'On Hold';
    date: string;
};

// --- Initial Data ---
const initialJobReports: JobReport[] = [
    { id: 'JOB-001', name: 'Project Alpha', totalCost: 1500, currency: 'USD', status: 'In Progress', date: '2023-10-26' },
    { id: 'JOB-002', name: 'Project Beta', totalCost: 3200, currency: 'EUR', status: 'Completed', date: '2023-09-15' },
    { id: 'JOB-003', name: 'Service Gamma', totalCost: 750, currency: 'USD', status: 'Completed', date: '2023-10-20' },
    { id: 'JOB-004', name: 'Project Delta', totalCost: 5000000, currency: 'IDR', status: 'On Hold', date: '2023-08-01' },
];

// --- Job Report Card Component ---
const JobReportCard = ({ report, onDelete }: { report: JobReport, onDelete: (id: string) => void }) => {
    const { toast } = useToast();
    const [isDeleting, setIsDeleting] = useState(false);
    const [formattedDate, setFormattedDate] = useState('');

    useEffect(() => {
        // Format date on the client-side to avoid hydration mismatch
        setFormattedDate(new Date(report.date).toLocaleDateString());
    }, [report.date]);

    const statusVariant = {
        'In Progress': 'default',
        'Completed': 'secondary',
        'On Hold': 'destructive',
    } as const;

    const handleDelete = () => {
        if (window.confirm(`Are you sure you want to delete "${report.name}"?`)) {
            setIsDeleting(true);
            // Simulate API call
            setTimeout(() => {
                onDelete(report.id);
                toast({
                    title: "Report Deleted",
                    description: `"${report.name}" has been successfully deleted.`,
                });
            }, 500);
        }
    };

    return (
        <Card className="flex flex-col hover:shadow-lg transition-shadow">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>{report.name}</CardTitle>
                        <CardDescription>{report.id}</CardDescription>
                    </div>
                    <Badge variant={statusVariant[report.status as keyof typeof statusVariant] || 'default'}>{report.status}</Badge>
                </div>
            </CardHeader>
            <CardContent className="flex-grow">
                <div className="text-2xl font-bold">
                    {new Intl.NumberFormat('en-US', { style: 'currency', currency: report.currency }).format(report.totalCost)}
                </div>
                <p className="text-xs text-muted-foreground">
                    Last update: {formattedDate || '...'}
                </p>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
                <Button variant="outline" size="sm" asChild>
                    <Link href={`/expense-report`}>
                      <Eye className="h-4 w-4 md:mr-2" />
                      <span className="hidden md:inline">Preview</span>
                    </Link>
                </Button>
                <Button variant="secondary" size="sm" asChild>
                    <Link href={`/expense-report`}>
                      <Pencil className="h-4 w-4 md:mr-2" />
                      <span className="hidden md:inline">Edit</span>
                    </Link>
                </Button>
                <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isDeleting}>
                    {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 md:mr-2" />}
                    <span className="hidden md:inline">Delete</span>
                </Button>
            </CardFooter>
        </Card>
    );
};

// --- Main Page Component ---
export default function ExpenseReportPage() {
    const [jobReports, setJobReports] = useState<JobReport[]>(initialJobReports);

    const handleDeleteReport = (id: string) => {
        setJobReports(prev => prev.filter(report => report.id !== id));
    };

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
                 <Button asChild>
                    <Link href="/expense-report/new">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        New Transaction
                    </Link>
                </Button>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Job Expense Overview</CardTitle>
                    <CardDescription>Summary of expenses categorized by job or project.</CardDescription>
                </CardHeader>
                <CardContent>
                    {jobReports.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {jobReports.map(report => (
                                <JobReportCard key={report.id} report={report} onDelete={handleDeleteReport} />
                            ))}
                        </div>
                    ) : (
                         <div className="text-center py-12">
                            <p className="text-muted-foreground">No job reports found.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}

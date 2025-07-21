
'use client';

import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Home, DollarSign, Calendar, ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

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


export default function ExpenseJobReportPage() {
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
    <main className="flex-1 p-6 md:p-8">
       <div className="flex items-center justify-between gap-4 mb-8">
         <div className="flex items-center gap-4">
            <Link href="/" passHref>
              <Button variant="outline" size="icon">
                <Home className="h-4 w-4" />
                <span className="sr-only">Home</span>
              </Button>
            </Link>
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Expense Job Report</h1>
         </div>
      </div>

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
    </main>
  );
}

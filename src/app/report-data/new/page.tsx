'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { ArrowLeft, Home } from 'lucide-react';

export default function NewReportPage() {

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
          <Link href="/report-data">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Link>
        </Button>
        <h1 className="font-headline text-3xl font-semibold tracking-tight">New Report</h1>
      </div>
        <Card>
          <CardHeader>
            <CardTitle>Report Details</CardTitle>
            <CardDescription>Fill in the details to create a new report.</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Form fields have been removed as requested. */}
            <div className="text-center py-12 text-muted-foreground">
                <p>Report creation functionality has been removed.</p>
            </div>
          </CardContent>
          <CardFooter className="flex justify-end gap-2">
            <Button type="button" variant="secondary" asChild>
              <Link href="/report-data">Cancel</Link>
            </Button>
            <Button type="submit" disabled>Create Report</Button>
          </CardFooter>
        </Card>
    </main>
  );
}

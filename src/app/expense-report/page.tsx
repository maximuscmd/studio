
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Home, FileStack } from 'lucide-react';

export default function ExpenseReportPage() {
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
      </div>

      <Card>
        <CardHeader>
            <div className="flex items-center justify-between">
                <div>
                    <CardTitle>Expense Reports</CardTitle>
                    <CardDescription>Manage your expense reports here.</CardDescription>
                </div>
                <Button asChild>
                    <Link href="/expense-job-report">
                        <FileStack className="mr-2 h-4 w-4" />
                        Go to Expense Job Report
                    </Link>
                </Button>
            </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <p className="text-muted-foreground">Expense report functionality is coming soon.</p>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

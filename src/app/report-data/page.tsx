
'use client';

import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Home } from 'lucide-react';

export default function ReportDataPage() {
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
            <h1 className="font-headline text-3xl font-semibold tracking-tight">Report Data</h1>
         </div>
      </div>
       <div className="text-center py-12">
          <p className="text-muted-foreground">This feature has been removed.</p>
       </div>
    </main>
  );
}

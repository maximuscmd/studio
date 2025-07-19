
'use client';

import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Home, ArchiveIcon } from 'lucide-react';

export default function ReportArchivePage() {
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
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Report Archive</h1>
         </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Archived Reports</CardTitle>
              <CardDescription>View your archived reports here.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
            <div className="text-center py-12">
                <ArchiveIcon className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="mt-2 text-sm font-medium text-foreground">No archived reports</h3>
                <p className="mt-1 text-sm text-muted-foreground">There are currently no reports in the archive.</p>
            </div>
        </CardContent>
      </Card>
    </main>
  );
}


'use client';

import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Home, ListChecks, FileText, PlusCircle, Archive } from 'lucide-react';

export default function ReportDataPage() {
    
    const features = [
        {
          title: "Create New Report",
          description: "Start a new service report from scratch.",
          href: "/report-data/new",
          icon: <PlusCircle className="w-8 h-8 text-primary" />,
        },
        {
          title: "View Reports",
          description: "Browse, manage, and archive existing reports.",
          href: "/report-data/overview",
          icon: <ListChecks className="w-8 h-8 text-primary" />,
        },
    ];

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
                    <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Job Report</h1>
                </div>
                 <Button asChild>
                    <Link href="/report-data/archive">
                        <Archive className="mr-2 h-4 w-4" />
                        Archive
                    </Link>
                </Button>
            </div>
             <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {features.map((feature) => (
                <Link 
                  href={feature.href} 
                  key={feature.title} 
                  className={`focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-lg ${feature.href === '#' ? 'cursor-not-allowed' : ''}`}
                  onClick={(e) => { if (feature.href === '#') e.preventDefault(); }}
                >
                  <Card className={`hover:shadow-lg transition-shadow duration-300 h-full ${feature.href === '#' ? 'opacity-60' : ''}`}>
                    <CardHeader className="flex flex-row items-center gap-4 space-y-0 pb-2">
                      <div className="bg-primary/10 p-3 rounded-full">
                        {feature.icon}
                      </div>
                      <CardTitle className="font-headline text-xl text-primary">{feature.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground">{feature.description}</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
        </main>
    );
}

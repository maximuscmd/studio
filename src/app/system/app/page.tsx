
'use client';

import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { ArrowLeft, Settings } from 'lucide-react';

export default function AppSettingsPage() {
    return (
        <main className="flex-1 p-6 md:p-8">
            <div className="flex items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                    <Link href="/system" passHref>
                        <Button variant="outline" size="icon">
                            <ArrowLeft className="h-4 w-4" />
                            <span className="sr-only">Back</span>
                        </Button>
                    </Link>
                    <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">App Settings</h1>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Application Settings</CardTitle>
                    <CardDescription>
                        Manage general settings for the application. This section is under construction.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                     <div className="text-center py-12">
                        <Settings className="mx-auto h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-medium">Coming Soon</h3>
                        <p className="mt-1 text-sm text-muted-foreground">More application settings will be available here.</p>
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}

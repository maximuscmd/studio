
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

// This page now acts as a redirector to the overview page.
export default function ExpenseReportRedirectPage() {
    const router = useRouter();

    useEffect(() => {
        router.replace('/expense-report/overview');
    }, [router]);

    return (
        <main className="flex min-h-screen flex-col items-center justify-center p-24">
            <Loader2 className="h-16 w-16 animate-spin" />
            <p className="mt-4 text-muted-foreground">Redirecting to expense report overview...</p>
        </main>
    );
}

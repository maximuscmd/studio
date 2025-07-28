
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function PortalPage() {
    const router = useRouter();

    useEffect(() => {
        router.replace('/auth/request-register');
    }, [router]);

    return (
        <main className="flex min-h-screen flex-col items-center justify-center p-24">
            <Loader2 className="h-16 w-16 animate-spin" />
            <p className="mt-4 text-muted-foreground">Redirecting to registration portal...</p>
        </main>
    );
}

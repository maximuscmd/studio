
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useBranding } from '@/contexts/branding-context';
import { LogIn, UserPlus, ShieldPlus } from 'lucide-react';

export default function PortalPage() {
  const { branding, logo, loading: brandingLoading } = useBranding();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md text-center shadow-2xl">
        <CardHeader className="pb-4">
            <div className="flex flex-col items-center justify-center gap-4 mb-4">
              {logo && <Image src={logo} alt="Company Logo" width={80} height={80} className="rounded-md object-contain" />}
              {!brandingLoading && (
                 <h1 
                  className="font-headline tracking-tight"
                  style={{
                    fontSize: `${branding.fontSize * 0.9}px`,
                    color: branding.color,
                    fontFamily: `'${branding.fontFamily}', sans-serif`,
                  }}
                >
                  {branding.text}
                </h1>
              )}
            </div>
            <CardTitle className="text-3xl font-bold text-primary">
                Welcome to CS Portal
            </CardTitle>
            <CardDescription className="text-base">
                Your one-stop solution for service management.
            </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
             <Button asChild size="lg" className="w-full">
                <Link href="/auth/technician">
                    <LogIn className="mr-2" />
                    Login
                </Link>
            </Button>
            <div className="grid grid-cols-2 gap-4">
                <Button asChild variant="outline">
                     <Link href="/auth/request-register">
                        <UserPlus className="mr-2" />
                        Register User
                    </Link>
                </Button>
                 <Button asChild variant="outline">
                     <Link href="/auth/request-admin">
                        <ShieldPlus className="mr-2" />
                        Register Admin
                    </Link>
                </Button>
            </div>
        </CardContent>
      </Card>
    </main>
  );
}

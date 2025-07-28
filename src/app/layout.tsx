
import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { LayoutDashboard, Users, Wrench, FileText } from 'lucide-react';
import { MainNav } from '@/components/main-nav';
import { BrandingProvider } from '@/contexts/branding-context';
import { AuthProvider } from '@/contexts/auth-context';
import { EngineerProvider } from '@/contexts/engineer-context';
import { ClientProvider } from '@/contexts/client-context';
import { ReportProvider } from '@/contexts/report-context';
import { ExpenseReportProvider } from '@/contexts/expense-report-context';
import { RegistrationRequestProvider } from '@/contexts/registration-request-context';
import { SyncStatusProvider } from '@/contexts/sync-status-context';
import { FirebaseConfig } from '@/lib/firebase';


export const metadata: Metadata = {
  title: 'SOLNA',
  description: 'Your central hub for CS tools and resources.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  // Read server-side environment variables
  const firebaseConfig: FirebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Alfa+Slab+One&family=Bebas+Neue&family=Caveat&family=Cormorant+Garamond:wght@400;700&family=Dancing+Script&family=Inconsolata&family=Indie+Flower&family=Inter:wght@400;500;700&family=Lato:wght@400;700&family=Lobster&family=Lora&family=Merriweather&family=Montserrat&family=Nunito&family=Open+Sans&family=Oswald&family=PT+Serif&family=Pacifico&family=Playfair+Display:wght@400;700&family=Poppins&family=Raleway&family=Roboto+Mono:wght@400;700&family=Roboto:wght@400;700&family=Space+Grotesk:wght@400;700&family=Space+Mono&display=swap" rel="stylesheet" />
      </head>
      <body className="antialiased">
        <BrandingProvider>
          <ClientProvider>
            <EngineerProvider>
              <AuthProvider firebaseConfig={firebaseConfig}>
                <RegistrationRequestProvider>
                    <ReportProvider>
                      <ExpenseReportProvider>
                        <SyncStatusProvider>
                            <div className="flex flex-col min-h-screen">
                              <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                                <div className="container flex h-16 items-center">
                                  <MainNav />
                                </div>
                              </header>
                              <main className="flex-1">
                                {children}
                              </main>
                            </div>
                            <Toaster />
                        </SyncStatusProvider>
                      </ExpenseReportProvider>
                    </ReportProvider>
                </RegistrationRequestProvider>
              </AuthProvider>
            </EngineerProvider>
          </ClientProvider>
        </BrandingProvider>
      </body>
    </html>
  );
}

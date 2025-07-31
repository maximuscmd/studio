
import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { MainNav } from '@/components/main-nav';
import { BrandingProvider } from '@/contexts/branding-context';
import { AuthProvider } from '@/contexts/auth-context';
import { EngineerProvider } from '@/contexts/engineer-context';
import { ClientProvider } from '@/contexts/client-context';
import { ReportProvider } from '@/contexts/report-context';
import { ExpenseReportProvider } from '@/contexts/expense-report-context';
import { RegistrationRequestProvider } from '@/contexts/registration-request-context';
import { SyncStatusProvider } from '@/contexts/sync-status-context';
import { FolderProvider } from '@/contexts/folder-context';


export const metadata: Metadata = {
  title: 'SOLNA',
  description: 'Your central hub for CS tools and resources.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Alfa+Slab+One&family=Bebas+Neue&family=Caveat&family=Cormorant+Garamond:wght@400;700&family=Dancing+Script&family=Inconsolata&family=Indie+Flower&family=Inter:wght@400;500;700&family=Lato:wght@400;700&family=Lobster&family=Lora&family=Merriweather&family=Montserrat&family=Nunito&family=Open+Sans&family=Oswald&family=PT+Serif&family=Pacifico&family=Playfair+Display:wght@400;700&family=Poppins&family=Raleway&family=Roboto+Mono:wght@400;700&family=Roboto:wght@400;700&family=Space+Grotesk:wght@400;700&family=Space+Mono&display=swap" rel="stylesheet" />
      </head>
      <body className="antialiased">
        <SyncStatusProvider>
          <AuthProvider>
            <BrandingProvider>
                <ClientProvider>
                    <EngineerProvider>
                        <RegistrationRequestProvider>
                            <FolderProvider>
                                <ReportProvider>
                                    <ExpenseReportProvider>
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
                                    </ExpenseReportProvider>
                                </ReportProvider>
                            </FolderProvider>
                        </RegistrationRequestProvider>
                    </EngineerProvider>
                </ClientProvider>
            </BrandingProvider>
          </AuthProvider>
        </SyncStatusProvider>
      </body>
    </html>
  );
}

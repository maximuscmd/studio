
'use client';

import { ClientProvider } from '@/contexts/client-context';

export default function ExpenseReportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClientProvider>
        {children}
    </ClientProvider>
  );
}

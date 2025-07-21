
'use client';

import { ClientProvider } from '@/contexts/client-context';
import { EngineerProvider } from '@/contexts/engineer-context';

export default function ExpenseReportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClientProvider>
      <EngineerProvider>
        {children}
      </EngineerProvider>
    </ClientProvider>
  );
}


'use client';

import { ClientProvider } from '@/contexts/client-context';
import { EngineerProvider } from '@/contexts/engineer-context';
import { ExpenseReportProvider } from '@/contexts/expense-report-context';

export default function ExpenseReportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClientProvider>
      <EngineerProvider>
        <ExpenseReportProvider>{children}</ExpenseReportProvider>
      </EngineerProvider>
    </ClientProvider>
  );
}

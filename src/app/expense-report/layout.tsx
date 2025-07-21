
'use client';

import { TransactionProvider } from '@/contexts/transaction-context';
import { ClientProvider } from '@/contexts/client-context';

export default function ExpenseReportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClientProvider>
        <TransactionProvider>{children}</TransactionProvider>
    </ClientProvider>
  );
}

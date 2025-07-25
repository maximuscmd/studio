
'use client';

import { EngineerProvider } from '@/contexts/engineer-context';
import { ReportProvider } from '@/contexts/report-context';
import { ExpenseReportProvider } from '@/contexts/expense-report-context';

export default function EngineerDataLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
      <ReportProvider>
        <ExpenseReportProvider>
            {children}
        </ExpenseReportProvider>
      </ReportProvider>
  );
}

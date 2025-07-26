
'use client';

import { ReportProvider } from '@/contexts/report-context';
import { ExpenseReportProvider } from '@/contexts/expense-report-context';
import { PdfArchiveProvider } from '@/contexts/pdf-archive-context';
import { FolderProvider } from '@/contexts/folder-context';
import { RegistrationRequestProvider } from '@/contexts/registration-request-context';
import { EngineerProvider } from '@/contexts/engineer-context';

export default function SystemLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ReportProvider>
      <ExpenseReportProvider>
        <PdfArchiveProvider>
          <FolderProvider>
            <RegistrationRequestProvider>
              <EngineerProvider>
                {children}
              </EngineerProvider>
            </RegistrationRequestProvider>
          </FolderProvider>
        </PdfArchiveProvider>
      </ExpenseReportProvider>
    </ReportProvider>
  );
}

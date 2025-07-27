
'use client';

import { ReportProvider } from '@/contexts/report-context';
import { ClientProvider } from '@/contexts/client-context';
import { FolderProvider } from '@/contexts/folder-context';
import { EngineerProvider } from '@/contexts/engineer-context';

export default function ReportDataLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClientProvider>
      <EngineerProvider>
        <ReportProvider>
          <FolderProvider>{children}</FolderProvider>
        </ReportProvider>
      </EngineerProvider>
    </ClientProvider>
  );
}

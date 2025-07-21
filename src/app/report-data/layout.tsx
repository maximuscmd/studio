
'use client';

import { ReportProvider } from '@/contexts/report-context';
import { ClientProvider } from '@/contexts/client-context';
import { EngineerProvider } from '@/contexts/engineer-context';
import { FolderProvider } from '@/contexts/folder-context';

export default function ReportDataLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClientProvider>
      <EngineerProvider>
        <FolderProvider>
          <ReportProvider>{children}</ReportProvider>
        </FolderProvider>
      </EngineerProvider>
    </ClientProvider>
  );
}

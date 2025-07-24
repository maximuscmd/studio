
'use client';

import { ReportProvider } from '@/contexts/report-context';
import { ClientProvider } from '@/contexts/client-context';
import { FolderProvider } from '@/contexts/folder-context';

export default function ReportDataLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClientProvider>
      <ReportProvider>
        <FolderProvider>{children}</FolderProvider>
      </ReportProvider>
    </ClientProvider>
  );
}

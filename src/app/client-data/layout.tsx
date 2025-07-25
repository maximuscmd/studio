
'use client';

import { ClientProvider } from '@/contexts/client-context';
import { FolderProvider } from '@/contexts/folder-context';

export default function ClientDataLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClientProvider>
      <FolderProvider>{children}</FolderProvider>
    </ClientProvider>
  );
}

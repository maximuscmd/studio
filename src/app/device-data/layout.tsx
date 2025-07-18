
'use client';

import { DeviceProvider } from '@/contexts/device-context';
import { ClientProvider } from '@/contexts/client-context';

export default function DeviceDataLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClientProvider>
        <DeviceProvider>{children}</DeviceProvider>
    </ClientProvider>
  );
}

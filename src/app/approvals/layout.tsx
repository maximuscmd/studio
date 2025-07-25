
'use client';

import { RegistrationRequestProvider } from '@/contexts/registration-request-context';

export default function ApprovalsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RegistrationRequestProvider>
        {children}
    </RegistrationRequestProvider>
  );
}

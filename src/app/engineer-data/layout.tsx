
'use client';

import { EngineerProvider } from '@/contexts/engineer-context';

export default function EngineerDataLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <EngineerProvider>{children}</EngineerProvider>;
}

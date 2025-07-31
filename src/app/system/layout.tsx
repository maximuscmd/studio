
'use client';

// All providers are now in the root layout. This file is for potential future layout components specific to system settings.
export default function SystemLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
        {children}
    </>
  );
}

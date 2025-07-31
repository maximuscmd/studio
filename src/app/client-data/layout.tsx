
'use client';

// All providers are now in the root layout. This file is for potential future layout components specific to client data.
export default function ClientDataLayout({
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

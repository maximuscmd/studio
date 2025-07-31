
'use client';

// All providers are now in the root layout. This file is for potential future layout components specific to engineer data.
export default function EngineerDataLayout({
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

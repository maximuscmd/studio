
'use client';

// All providers are now in the root layout. This file is for potential future layout components specific to approvals.
export default function ApprovalsLayout({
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

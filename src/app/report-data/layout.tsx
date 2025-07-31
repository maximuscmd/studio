
'use client';

// All providers are now in the root layout. This file is for potential future layout components specific to report data.
export default function ReportDataLayout({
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

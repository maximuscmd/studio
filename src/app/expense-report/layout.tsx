
'use client';

// All providers are now in the root layout. This file is for potential future layout components specific to expense reports.
export default function ExpenseReportLayout({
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

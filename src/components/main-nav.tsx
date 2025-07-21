
'use client';

import Link from 'next/link';

export function MainNav() {

  return (
    <div className="flex w-full items-center justify-between">
      <Link href="/" className="flex items-center space-x-2">
        <span className="font-bold font-headline text-primary text-lg">SOLNA</span>
      </Link>
    </div>
  );
}

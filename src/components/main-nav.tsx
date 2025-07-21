
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export function MainNav() {
  const pathname = usePathname();

  const navLinks = [
    { href: '/client-data', label: 'Client Data' },
    { href: '/engineer-data', label: 'Engineer Data' },
    { href: '/report-data', label: 'Report Data' },
  ];

  return (
    <div className="flex w-full items-center justify-between">
      <div className="flex items-center gap-6">
        <Link href="/" className="flex items-center space-x-2">
          <span className="font-bold font-headline text-primary text-lg">SOLNA</span>
        </Link>
        <nav className="hidden md:flex items-center gap-4">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "text-sm font-medium transition-colors hover:text-primary",
                pathname.startsWith(link.href) ? "text-primary" : "text-muted-foreground"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

       <div className="md:hidden">
          {/* Mobile menu could be added here in the future */}
       </div>
    </div>
  );
}

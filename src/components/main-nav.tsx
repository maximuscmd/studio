
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { LayoutDashboard, Users, Wrench, FileText } from 'lucide-react';

export function MainNav() {
  const pathname = usePathname();

  const navItems = [
    { href: '/', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: '/client-data', label: 'Client Data', icon: <Users className="h-4 w-4" /> },
    { href: '/engineer-data', label: 'Engineer Data', icon: <Wrench className="h-4 w-4" /> },
    { href: '/report-data', label: 'Report Data', icon: <FileText className="h-4 w-4" /> },
  ];

  return (
    <div className="flex w-full items-center justify-between">
      <Link href="/" className="flex items-center space-x-2">
        <span className="font-bold font-headline text-primary text-lg">SOLNA</span>
      </Link>
      <nav className="hidden md:flex items-center space-x-6 text-sm font-medium">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'transition-colors hover:text-primary',
              pathname === item.href ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}


'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useBranding } from '@/contexts/branding-context';

const LOGO_STORAGE_KEY = 'company-logo';

export function MainNav() {
  const pathname = usePathname();
  const [logo, setLogo] = useState<string | null>(null);
  const { branding, loading } = useBranding();

  useEffect(() => {
    const handleStorageChange = () => {
      const storedLogo = localStorage.getItem(LOGO_STORAGE_KEY);
      setLogo(storedLogo);
    };

    // Initial load
    handleStorageChange();

    // Listen for changes from other tabs/windows
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const navLinks = [
    { href: '/client-data', label: 'Client Data' },
    { href: '/engineer-data', label: 'Engineer Data' },
    { href: '/report-data', label: 'Report Data' },
    { href: '/expense-report', label: 'Expense Report' },
    { href: '/gallery', label: 'General Collection' },
  ];

  return (
    <div className="flex w-full items-center justify-between">
      <div className="flex items-center gap-6">
        <Link href="/" className="flex items-center space-x-2">
          {logo && <Image src={logo} alt="Company Logo" width={36} height={36} className="rounded object-contain" />}
          {!loading && (
            <span 
              className="font-bold font-headline"
              style={{
                color: branding.color,
                fontSize: `${branding.fontSize * 0.6}px`, // Scale down for nav
                fontFamily: `'${branding.fontFamily}', sans-serif`,
              }}
            >
              {branding.text}
            </span>
          )}
        </Link>
      </div>
      <nav className="hidden md:flex items-center gap-4 text-sm">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'text-muted-foreground transition-colors hover:text-foreground',
                pathname?.startsWith(link.href) && 'text-foreground font-medium'
              )}
            >
              {link.label}
            </Link>
          ))}
      </nav>
       <div className="md:hidden">
          {/* Mobile menu could be added here in the future */}
       </div>
    </div>
  );
}

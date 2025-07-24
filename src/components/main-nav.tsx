
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useBranding } from '@/contexts/branding-context';
import { useAuth } from '@/contexts/auth-context';

export function MainNav() {
  const pathname = usePathname();
  const { branding, logo, loading } = useBranding();
  const { authenticatedTechnician } = useAuth();

  const adminNavLinks = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/client-data', label: 'Client Data' },
    { href: '/engineer-data', label: 'Engineer Data' },
    { href: '/report-data', label: 'Report Data' },
    { href: '/expense-report', label: 'Expense Report' },
    { href: '/gallery', label: 'General Collection' },
  ];
  
  const technicianNavLinks = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/report-data/new', label: 'New Report' },
    { href: '/report-data', label: 'Report List' },
    { href: '/expense-report', label: 'Expense Report' },
    { href: '/client-data', label: 'Clients' },
  ];

  const navLinks = authenticatedTechnician ? technicianNavLinks : adminNavLinks;

  // Don't render the nav on the root (login/register) page
  const hideNav = ['/', '/auth/technician'].includes(pathname);
  if (hideNav) {
      return null;
  }

  return (
    <div className="flex w-full items-center justify-between">
      <div className="flex items-center gap-6">
        <Link href="/dashboard" className="flex items-center space-x-2">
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
                pathname === link.href ? 'text-foreground font-medium' :
                pathname?.startsWith(link.href) && link.href !== '/dashboard' ? 'text-foreground font-medium' : ''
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

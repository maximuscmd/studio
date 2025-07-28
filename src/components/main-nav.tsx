'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useBranding } from '@/contexts/branding-context';
import { useAuth } from '@/contexts/auth-context';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from './ui/button';
import { Menu, UserCircle } from 'lucide-react';
import { SyncStatusIndicator } from './sync-status-indicator';


export function MainNav() {
  const pathname = usePathname();
  const { branding, logo, loading } = useBranding();
  const { authenticatedTechnician, authenticatedClient, isAdmin, logout } = useAuth();

  const adminNavLinks = [
    { href: '/', label: 'Dashboard' },
    { href: '/client-data', label: 'Client Data' },
    { href: '/engineer-data', label: 'Engineer Data' },
    { href: '/report-data/overview', label: 'Job Report' },
    { href: '/expense-report/overview', label: 'Expense Report' },
  ];
  
  const technicianNavLinks = [
    { href: '/', label: 'Dashboard' },
    { href: '/report-data/overview', label: 'Job Report' },
    { href: '/expense-report/overview', label: 'Expense Report' },
    { href: '/client-data', label: 'Clients' },
  ];

  const clientNavLinks = [
    { href: '/', label: 'Dashboard' },
    { href: '/report-data/overview', label: 'My Reports' },
  ];

  const getNavLinks = () => {
    if (isAdmin) return adminNavLinks;
    if (authenticatedTechnician) return technicianNavLinks;
    if (authenticatedClient) return clientNavLinks;
    return [];
  };

  const navLinks = getNavLinks();


  // Don't render the nav on auth pages
  const hideNav = ['/auth/register', '/auth/technician', '/auth/admin', '/auth/forgot-password', '/auth/change-password', '/auth/request-register'].includes(pathname);
  if (hideNav) {
      return null;
  }

  const getWelcomeInfo = () => {
      if(isAdmin) return { name: "Admin", role: "Administrator" };
      if(authenticatedTechnician) return { name: authenticatedTechnician.firstName, role: "Technician" };
      if(authenticatedClient) return { name: authenticatedClient.contact.firstName, role: `Client - ${authenticatedClient.client.name}` };
      return { name: 'Guest', role: ''};
  }

  const { name, role } = getWelcomeInfo();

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
         <nav className="hidden md:flex items-center gap-4 text-sm">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'text-muted-foreground transition-colors hover:text-foreground',
                pathname === link.href ? 'text-foreground font-medium' :
                link.href !== '/' && pathname?.startsWith(link.href) ? 'text-foreground font-medium' : ''
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      
      <div className="flex items-center gap-2">
         <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                    <Menu />
                    <span className="sr-only">Open Menu</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuLabel>Navigation</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {navLinks.map(link => (
                     <Link href={link.href} key={`mobile-${link.href}`}>
                        <DropdownMenuItem>{link.label}</DropdownMenuItem>
                    </Link>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>

        <SyncStatusIndicator />

        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                 <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <UserCircle className="h-8 w-8" />
                 </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none">{name}</p>
                        <p className="text-xs leading-none text-muted-foreground">{role}</p>
                    </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => {
                  if (confirm('Are you sure you want to log out?')) {
                    logout();
                  }
                }}>
                    Log out
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}


'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton } from "@/components/ui/sidebar";
import { LayoutDashboard, Users, Wrench, FileText, Globe } from "lucide-react";

export function SidebarNav() {
    const pathname = usePathname();

    const navItems = [
        { href: "/", label: "Dashboard", icon: <LayoutDashboard />, active: pathname === '/' },
        { href: "/client-data", label: "Client Data", icon: <Users />, active: pathname.startsWith('/client-data') },
        { href: "/engineer-data", label: "Engineer Data", icon: <Wrench />, active: pathname.startsWith('/engineer-data') },
        { 
          href: "/report-data", 
          label: "Report Data", 
          icon: <FileText />, 
          active: pathname.startsWith('/report-data')
        },
    ];

    const externalLinks = [
        { href: "https://firebase.google.com", label: "Website", icon: <Globe /> }
    ];

    return (
        <div className="flex flex-col justify-between h-full">
            <SidebarMenu>
                {navItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton asChild isActive={item.active}>
                            <Link href={item.href}>
                                {item.icon}
                                <span>{item.label}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                ))}
            </SidebarMenu>
            <SidebarMenu>
                {externalLinks.map((item) => (
                    <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton asChild>
                            <a href={item.href} target="_blank" rel="noopener noreferrer">
                                {item.icon}
                                <span>{item.label}</span>
                            </a>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                ))}
            </SidebarMenu>
        </div>
    )
}

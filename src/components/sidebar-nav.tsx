
'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton } from "@/components/ui/sidebar";
import { LayoutDashboard, Users, Wrench, FileText, Archive } from "lucide-react";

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
          active: pathname.startsWith('/report-data') && !pathname.startsWith('/report-data/archive')
        },
        { 
          href: "/report-data/archive", 
          label: "Archive", 
          icon: <Archive />, 
          active: pathname.startsWith('/report-data/archive') 
        },
    ]

    return (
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
    )
}

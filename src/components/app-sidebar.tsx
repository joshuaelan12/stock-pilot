
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation'; // Import useRouter
import { LayoutDashboard, Package, Wand2, Boxes, LogOut } from 'lucide-react'; // Add LogOut icon
import { cn } from '@/lib/utils';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from '@/components/ui/sidebar';
import Logo from '@/components/logo';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/products', label: 'Products', icon: Boxes },
  { href: '/restock-wizard', label: 'Restock Wizard', icon: Wand2 },
];

export default function AppSidebar() {
  const { open } = useSidebar();
  const router = useRouter(); // Initialize useRouter

  // In a real app, usePathname hook from next/navigation would be used in a client component for isActive.
  // For now, isActive is determined by direct comparison which might not cover all cases like nested routes.

  const handleLogout = () => {
    // In a real app, you would call a server action here to clear the session.
    // For now, we just redirect to the login page.
    router.push('/login');
  };

  return (
    <Sidebar collapsible="icon" variant="sidebar" side="left">
      <SidebarHeader className="p-4">
        <Link href="/" className="flex items-center gap-2">
          <Logo />
          <span className={cn("font-semibold text-xl", {"hidden": !open && typeof open !== 'undefined' }, "group-data-[collapsible=icon]:hidden")}>StockPilot</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {navItems.map((item) => (
            <SidebarMenuItem key={item.label}>
              <SidebarMenuButton
                asChild
                // Consider using usePathname() from 'next/navigation' here for accurate active state
                // isActive={pathname === item.href}
                tooltip={{ children: item.label, className: "group-data-[collapsible=icon]:block hidden" }}
              >
                <Link href={item.href}>
                  <item.icon />
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-2 mt-auto">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              tooltip={{ children: "Logout", className: "group-data-[collapsible=icon]:block hidden" }}
            >
              <LogOut />
              <span>Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

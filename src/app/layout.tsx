import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import Link from 'next/link';
import { LayoutDashboard, Package, Wand2, Boxes } from 'lucide-react';
import './globals.css';
import { cn } from '@/lib/utils';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
  SidebarInset,
  useSidebar,
} from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/toaster';
import { Button } from '@/components/ui/button';
import Logo from '@/components/logo';


const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'StockPilot',
  description: 'Inventory Management and Restock System',
};

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/products', label: 'Products', icon: Boxes },
  { href: '/restock-wizard', label: 'Restock Wizard', icon: Wand2 },
];

function AppSidebar() {
  const { open } = useSidebar();
  // NOTE: The useSidebar hook and its context handle dynamic updates.
  // For initial state based on path, you might need client-side logic or pass path to SidebarMenuButton.
  // For simplicity, isActive is not fully implemented here for server components.
  // In a real app, usePathname hook from next/navigation would be used in a client component.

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
                // isActive={pathname === item.href} // Requires client component for pathname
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
        {/* You can add footer items here if needed */}
      </SidebarFooter>
    </Sidebar>
  );
}


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={cn(geistSans.variable, geistMono.variable, 'antialiased')}>
        <SidebarProvider defaultOpen={true}>
          <AppSidebar />
          <SidebarInset>
            <div className="p-4 md:p-6">
              <div className="flex items-center justify-between md:hidden mb-4">
                <Link href="/" className="flex items-center gap-2">
                  <Logo />
                  <span className="font-semibold text-xl">StockPilot</span>
                </Link>
                <SidebarTrigger />
              </div>
              {children}
            </div>
          </SidebarInset>
        </SidebarProvider>
        <Toaster />
      </body>
    </html>
  );
}

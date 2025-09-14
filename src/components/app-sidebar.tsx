
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LayoutDashboard, Boxes, Wand2, LogOut, ArrowRightLeft, BarChart, FileDown, History } from 'lucide-react';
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
import { ThemeToggle } from '@/components/theme-toggle';
import { auth } from '@/lib/firebase'; // Import Firebase auth instance
import { signOut } from 'firebase/auth'; // Import signOut function
import { useToast } from '@/hooks/use-toast';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from './ui/sheet';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/products', label: 'Manage Products', icon: Boxes },
  { href: '/products/actions', label: 'Product Actions', icon: ArrowRightLeft },
  { href: '/restock-wizard', label: 'Restock Wizard', icon: Wand2 },
  { href: '/analytics', label: 'Analytics', icon: BarChart },
  { href: '/reports', label: 'Reports', icon: FileDown },
  { href: '/activity', label: 'Activity Log', icon: History },
];

export default function AppSidebar() {
  const { open, isMobile, openMobile, setOpenMobile } = useSidebar();
  const router = useRouter();
  const { toast } = useToast();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      localStorage.removeItem('currentCompanyId');
      localStorage.removeItem('currentCompanyName');
      toast({ title: 'Logged Out', description: 'You have been successfully logged out.' });
      router.push('/login');
    } catch (error) {
      console.error('Error signing out: ', error);
      toast({ title: 'Logout Failed', description: 'Could not log you out. Please try again.', variant: 'destructive' });
    }
  };

  const sidebarContent = (
    <>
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
      <SidebarFooter className="p-2 mt-auto space-y-1">
        <SidebarMenu>
          <SidebarMenuItem>
            <ThemeToggle />
          </SidebarMenuItem>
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
    </>
  );

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent className="w-[--sidebar-width] bg-sidebar p-0 text-sidebar-foreground sm:max-w-sm" side="left">
          <SheetHeader>
            <SheetTitle className="sr-only">Main Navigation</SheetTitle>
          </SheetHeader>
          <div className="flex h-full w-full flex-col">{sidebarContent}</div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Sidebar collapsible="icon" variant="sidebar" side="left">
      <div className="hidden h-full flex-col md:flex">
        {sidebarContent}
      </div>
    </Sidebar>
  );
}

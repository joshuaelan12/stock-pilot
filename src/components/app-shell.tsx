
'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from '@/components/ui/sidebar';
import AppSidebar from '@/components/app-sidebar';
import Logo from '@/components/logo';

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = pathname === '/login' || pathname === '/signup';

  if (isAuthPage) {
    // For auth pages, render children directly without the sidebar
    // The (auth)/layout.tsx will provide its own specific layout
    return <>{children}</>;
  }

  // For all other pages, render with the sidebar layout
  return (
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
  );
}

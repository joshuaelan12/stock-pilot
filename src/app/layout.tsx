
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
// Removed Link, SidebarProvider, SidebarTrigger, SidebarInset, AppSidebar, Logo imports as they move to AppShell
import './globals.css';
import { cn } from '@/lib/utils';
import { Toaster } from '@/components/ui/toaster';
import AppShell from '@/components/app-shell'; // Import the new AppShell component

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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={cn(geistSans.variable, geistMono.variable, 'antialiased')}>
        <AppShell>{children}</AppShell> {/* Use AppShell to wrap children */}
        <Toaster />
      </body>
    </html>
  );
}

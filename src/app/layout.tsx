
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import Link from 'next/link';
import './globals.css';
import { cn } from '@/lib/utils';
import {
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from '@/components/ui/sidebar';
import AppSidebar from '@/components/app-sidebar'; // Import the new client component
import { Toaster } from '@/components/ui/toaster';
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={cn(geistSans.variable, geistMono.variable, 'antialiased')}>
        <SidebarProvider defaultOpen={true}>
          <AppSidebar /> {/* Use the new client component */}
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

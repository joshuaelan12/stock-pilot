
'use client';

import PageTitle from '@/components/page-title';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart, CartesianGrid, XAxis, Bar, YAxis, LineChart, Line, ResponsiveContainer, Tooltip, Legend } from "recharts";
import type { DailySale, StockLevel } from '@/types'; // Removed Transaction as it's not used here
import { useEffect, useState } from 'react';
import { Package, TrendingUp, AlertTriangle, DollarSign, Building } from 'lucide-react'; // Added Building icon
import { useRouter } from 'next/navigation'; // For potential redirection if not logged in

// Mock data - In a real app, this would be fetched based on companyId
const mockDailySales: DailySale[] = [
  { date: '2024-05-01', totalRevenue: 1200, itemsSold: 50, companyId: 'comp_alpha_corp_123' },
  { date: '2024-05-02', totalRevenue: 1500, itemsSold: 65, companyId: 'comp_alpha_corp_123' },
  { date: '2024-05-03', totalRevenue: 900, itemsSold: 40, companyId: 'comp_beta_inc_456' }, // Different company
  { date: '2024-05-04', totalRevenue: 1800, itemsSold: 75, companyId: 'comp_alpha_corp_123' },
  // ... add more data for different companies
];

const mockStockLevels: StockLevel[] = [
  { productId: 'P001', productName: 'Organic Coffee Beans', currentStock: 75, lowStockThreshold: 20, status: 'In Stock', companyId: 'comp_alpha_corp_123' },
  { productId: 'P002', productName: 'Artisan Bread Loaf', currentStock: 8, lowStockThreshold: 10, status: 'Low Stock', companyId: 'comp_alpha_corp_123' },
  { productId: 'P003', productName: 'Gourmet Cheese Selection', currentStock: 15, lowStockThreshold: 10, status: 'In Stock', companyId: 'comp_beta_inc_456' }, // Different company
  { productId: 'P004', productName: 'Imported Olive Oil', currentStock: 0, lowStockThreshold: 5, status: 'Out of Stock', companyId: 'comp_alpha_corp_123' },
  // ... add more data
];

export default function DashboardPage() {
  const router = useRouter();
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);
  const [currentCompanyName, setCurrentCompanyName] = useState<string | null>(null);
  
  const [totalProducts, setTotalProducts] = useState(0);
  const [lowStockItems, setLowStockItems] = useState(0);
  const [outOfStockItems, setOutOfStockItems] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [companyDailySales, setCompanyDailySales] = useState<DailySale[]>([]);

  useEffect(() => {
    // SIMULATION: Get companyId and companyName from localStorage
    // In a real app, this would come from a secure auth context/session.
    const storedCompanyId = localStorage.getItem('currentCompanyId');
    const storedCompanyName = localStorage.getItem('currentCompanyName');

    if (storedCompanyId && storedCompanyName) {
      setCurrentCompanyId(storedCompanyId);
      setCurrentCompanyName(storedCompanyName);
    } else {
      // If no company info, redirect to login. This is basic protection.
      // A real app would use middleware or server-side checks.
      console.log("No companyId found in localStorage, redirecting to login.");
      router.push('/login');
    }
  }, [router]);

  useEffect(() => {
    if (currentCompanyId) {
      // Filter mock data based on the current company
      const companyStock = mockStockLevels.filter(item => item.companyId === currentCompanyId);
      const relevantDailySales = mockDailySales.filter(sale => sale.companyId === currentCompanyId);
      setCompanyDailySales(relevantDailySales);

      setTotalProducts(companyStock.length);
      setLowStockItems(companyStock.filter(item => item.status === 'Low Stock').length);
      setOutOfStockItems(companyStock.filter(item => item.status === 'Out of Stock').length);
      setTotalRevenue(relevantDailySales.reduce((sum, sale) => sum + sale.totalRevenue, 0));
    }
  }, [currentCompanyId]);

  if (!currentCompanyId) {
    // Still loading company info or redirecting
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  // Placeholder for a loading spinner or skeleton UI if data is being fetched
  if (!currentCompanyId) {
     return <p>Loading company data or redirecting...</p>; // Or a proper loading component
  }


  return (
    <div className="space-y-6">
      <PageTitle>Dashboard {currentCompanyName ? `- ${currentCompanyName}` : ''}</PageTitle>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue (Company)</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">For your company's sales</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products (Company)</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalProducts}</div>
            <p className="text-xs text-muted-foreground">Managed by your company</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items (Company)</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{lowStockItems}</div>
            <p className="text-xs text-muted-foreground">Needs restocking soon</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Out of Stock (Company)</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{outOfStockItems}</div>
            <p className="text-xs text-muted-foreground">Immediate attention required</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Sales Overview (Company - Last 7 Days)</CardTitle>
            <CardDescription>Revenue per day for your company.</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={companyDailySales}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} />
                <YAxis />
                <Tooltip formatter={(value: number) => [`$${value.toLocaleString()}`, "Revenue"]} />
                <Legend />
                <Bar dataKey="totalRevenue" fill="hsl(var(--primary))" name="Revenue" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Items Sold (Company - Last 7 Days)</CardTitle>
            <CardDescription>Number of items sold per day by your company.</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={companyDailySales}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} />
                <YAxis />
                <Tooltip formatter={(value: number) => [value, "Items Sold"]} />
                <Legend />
                <Line type="monotone" dataKey="itemsSold" stroke="hsl(var(--accent))" strokeWidth={2} name="Items Sold" dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Basic Loader component (can be moved to ui components if used elsewhere)
function Loader2({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

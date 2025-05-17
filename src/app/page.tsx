
'use client';

import PageTitle from '@/components/page-title';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart, CartesianGrid, XAxis, Bar, YAxis, LineChart, Line, ResponsiveContainer, Tooltip, Legend } from "recharts";
import type { Product } from '@/types'; // Updated to Product
import { useEffect, useState } from 'react';
import { Package, AlertTriangle, DollarSign } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getProducts } from '@/app/products/actions';
import { mockDailySales } from '@/lib/data-store'; // Import shared sales data
import type { DailySale } from '@/types';


const DEFAULT_LOW_STOCK_THRESHOLD = 10;

export default function DashboardPage() {
  const router = useRouter();
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);
  const [currentCompanyName, setCurrentCompanyName] = useState<string | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(true);
  
  const [totalProducts, setTotalProducts] = useState(0);
  const [lowStockItems, setLowStockItems] = useState(0);
  const [outOfStockItems, setOutOfStockItems] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [companyDailySales, setCompanyDailySales] = useState<DailySale[]>([]);

  useEffect(() => {
    const storedCompanyId = localStorage.getItem('currentCompanyId');
    const storedCompanyName = localStorage.getItem('currentCompanyName');

    console.log('DashboardPage auth useEffect: storedCompanyId =', storedCompanyId);
    console.log('DashboardPage auth useEffect: storedCompanyName =', storedCompanyName);

    if (storedCompanyId && storedCompanyId.startsWith('comp_') && storedCompanyName && storedCompanyName.length >= 2) {
      setCurrentCompanyId(storedCompanyId);
      setCurrentCompanyName(storedCompanyName);
      console.log('DashboardPage: Successfully set companyId and companyName from localStorage.');
    } else {
      let reason = "Auth details not found or invalid.";
      if (!storedCompanyId || !storedCompanyId.startsWith('comp_')) {
        reason = `Invalid or missing companyId from localStorage: ${storedCompanyId}`;
      } else if (!storedCompanyName || storedCompanyName.length < 2) {
        reason = `Invalid or missing companyName from localStorage: '${storedCompanyName}'`;
      }
      console.log(`DashboardPage: Redirecting to login. Reason: ${reason}`);
      router.push('/login');
    }
    setIsLoadingAuth(false);
  }, [router]);

  useEffect(() => {
    if (currentCompanyId) {
      setIsLoadingData(true);
      const fetchData = async () => {
        try {
          // Fetch products for the current company
          const products: Product[] = await getProducts(currentCompanyId);
          setTotalProducts(products.length);

          let lowStockCount = 0;
          let outOfStockCount = 0;
          products.forEach(product => {
            if (product.stock === 0) {
              outOfStockCount++;
            } else if (product.stock <= (product.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD)) {
              lowStockCount++;
            }
          });
          setLowStockItems(lowStockCount);
          setOutOfStockItems(outOfStockCount);

          // Filter mock daily sales data based on the current company
          // mockDailySales is now imported from the shared store
          const relevantDailySales = mockDailySales.filter(sale => sale.companyId === currentCompanyId);
          setCompanyDailySales(relevantDailySales);
          
          // Calculate total revenue for the current company from its sales records
          const companyTotalRevenue = relevantDailySales.reduce((sum, sale) => sum + sale.totalRevenue, 0);
          setTotalRevenue(companyTotalRevenue);

        } catch (error) {
          console.error("DashboardPage: Error fetching product data", error);
          // Optionally set an error state and display a message to the user
        } finally {
          setIsLoadingData(false);
        }
      };
      fetchData();
    }
  }, [currentCompanyId]); // This effect re-runs when currentCompanyId changes.
                           // Re-render of this component due to revalidatePath('/') will also make it use the fresh mockDailySales from the store.

  if (isLoadingAuth || isLoadingData) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-2">
          {isLoadingAuth ? 'Loading authentication details...' : 'Loading dashboard data...'}
        </p>
      </div>
    );
  }
  
  if (!currentCompanyId) {
    // This condition should ideally be caught by isLoadingAuth or the redirect in the first useEffect
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-2">Verifying company information...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageTitle>Dashboard {currentCompanyName ? `- ${currentCompanyName}` : ''}</PageTitle>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Total for your company</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalProducts}</div>
            <p className="text-xs text-muted-foreground">Products in inventory</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{lowStockItems}</div>
            <p className="text-xs text-muted-foreground">Needs restocking soon</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Out of Stock Items</CardTitle>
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
            <CardTitle>Sales Overview</CardTitle>
            <CardDescription>Daily revenue for your company.</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={companyDailySales}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={(value) => new Date(value + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} />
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
            <CardTitle>Items Sold</CardTitle>
            <CardDescription>Daily items sold by your company.</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={companyDailySales}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={(value) => new Date(value + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} />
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

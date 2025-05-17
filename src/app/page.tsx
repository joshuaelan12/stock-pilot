'use client';

import PageTitle from '@/components/page-title';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart, CartesianGrid, XAxis, Bar, YAxis, LineChart, Line, ResponsiveContainer, Tooltip, Legend } from "recharts";
import type { Product, Transaction } from '@/types';
import { useEffect, useState } from 'react';
import { Package, AlertTriangle, DollarSign, ShoppingCart, PackagePlus, History } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getProducts } from '@/app/products/actions';
import { mockDailySales, mockTransactions } from '@/lib/data-store'; 
import type { DailySale } from '@/types';
import { format } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';

const DEFAULT_LOW_STOCK_THRESHOLD = 10;

export default function DashboardPage() {
  const router = useRouter();
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);
  const [currentCompanyName, setCurrentCompanyName] = useState<string | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(true);
  
  const [companyProducts, setCompanyProducts] = useState<Product[]>([]);
  // Product-derived stats will be calculated from companyProducts
  let totalProducts = 0;
  let lowStockItems = 0;
  let outOfStockItems = 0;

  // Sales and Transaction data will be filtered directly in render
  let currentCompanySalesData: DailySale[] = [];
  let currentTotalRevenue = 0;
  let currentCompanyTransactions: Transaction[] = [];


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
          const products: Product[] = await getProducts(currentCompanyId);
          setCompanyProducts(products);
        } catch (error) {
          console.error("DashboardPage: Error fetching product data", error);
          setCompanyProducts([]);
        } finally {
          setIsLoadingData(false);
        }
      };
      fetchData();
    }
  }, [currentCompanyId]); 

  if (!isLoadingAuth && currentCompanyId) {
    // Calculate product stats from companyProducts
    totalProducts = companyProducts.length;
    lowStockItems = 0;
    outOfStockItems = 0;
    companyProducts.forEach(product => {
      if (product.stock === 0) {
        outOfStockItems++;
      } else if (product.stock <= (product.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD)) {
        lowStockItems++;
      }
    });

    // Filter sales data
    currentCompanySalesData = mockDailySales.filter(sale => sale.companyId === currentCompanyId);
    currentTotalRevenue = currentCompanySalesData.reduce((sum, sale) => sum + sale.totalRevenue, 0);

    // Filter and sort transaction data
    currentCompanyTransactions = mockTransactions
      .filter(transaction => transaction.companyId === currentCompanyId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }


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
            <div className="text-2xl font-bold">${currentTotalRevenue.toLocaleString()}</div>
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

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Transaction Feed</CardTitle>
            <CardDescription>Recent stock movements for your company.</CardDescription>
          </CardHeader>
          <CardContent>
            {currentCompanyTransactions.length > 0 ? (
              <ScrollArea className="h-[300px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]"></TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-right">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentCompanyTransactions.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell>
                          {tx.type === 'sale' ? <ShoppingCart className="h-5 w-5 text-red-500" /> : <PackagePlus className="h-5 w-5 text-green-500" />}
                        </TableCell>
                        <TableCell className="font-medium">{tx.productName}</TableCell>
                        <TableCell>
                          <span className={`capitalize px-2 py-1 text-xs rounded-full ${tx.type === 'sale' ? 'bg-red-500/10 text-red-700 dark:text-red-400' : 'bg-green-500/10 text-green-700 dark:text-green-400'}`}>
                            {tx.type}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">{tx.quantity}</TableCell>
                        <TableCell className="text-right">{tx.amount ? `$${tx.amount.toFixed(2)}` : '-'}</TableCell>
                        <TableCell className="text-right text-xs text-muted-foreground">
                          {format(new Date(tx.timestamp), "MMM d, HH:mm")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            ) : (
              <div className="flex flex-col items-center justify-center h-[300px] text-center">
                <History className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No transactions recorded yet.</p>
                <p className="text-xs text-muted-foreground">Sales and restocks will appear here.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Sales Overview</CardTitle>
              <CardDescription>Daily revenue for your company.</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={currentCompanySalesData}>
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
                <LineChart data={currentCompanySalesData}>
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

'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Package, DollarSign, BarChart3, TrendingUp, Circle } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import type { Product, Transaction } from '@/types';
import PageTitle from '@/components/page-title';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getProducts, getTransactions } from '@/app/products/actions';
import { ScrollArea } from '@/components/ui/scroll-area';

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

export default function AnalyticsPage() {
  const router = useRouter();
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    const storedCompanyId = localStorage.getItem('currentCompanyId');
    if (storedCompanyId) {
      setCurrentCompanyId(storedCompanyId);
    } else {
      router.push('/login');
    }
  }, [router]);

  useEffect(() => {
    if (currentCompanyId) {
      const fetchData = async () => {
        setIsLoading(true);
        try {
          const [productsData, transactionsData] = await Promise.all([
            getProducts(currentCompanyId),
            getTransactions(currentCompanyId),
          ]);
          setProducts(productsData);
          setTransactions(transactionsData);
        } catch (error) {
          console.error("AnalyticsPage: Error fetching data", error);
        } finally {
          setIsLoading(false);
        }
      };
      fetchData();
    }
  }, [currentCompanyId]);

  const inventoryValue = useMemo(() => {
    return products.reduce((sum, product) => sum + product.stock * product.price, 0);
  }, [products]);

  const totalStockUnits = useMemo(() => {
    return products.reduce((sum, product) => sum + product.stock, 0);
  }, [products]);
  
  const topSellingProducts = useMemo(() => {
    const sales = transactions.filter(tx => tx.type === 'sale');
    const productSales = sales.reduce((acc, tx) => {
      acc[tx.productId] = (acc[tx.productId] || 0) + tx.quantity;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(productSales)
      .map(([productId, quantitySold]) => {
        const product = products.find(p => p.id === productId);
        return {
          ...product,
          quantitySold,
        };
      })
      .filter(p => p.id)
      .sort((a, b) => b.quantitySold - a.quantitySold)
      .slice(0, 10);
  }, [transactions, products]);

  const salesByCategory = useMemo(() => {
    const sales = transactions.filter(tx => tx.type === 'sale');
    const categoryRevenue = sales.reduce((acc, tx) => {
      const product = products.find(p => p.id === tx.productId);
      const category = product?.category || 'Uncategorized';
      const revenue = tx.amount || 0;
      acc[category] = (acc[category] || 0) + revenue;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(categoryRevenue).map(([name, value]) => ({ name, value }));
  }, [transactions, products]);


  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-2">Loading analytics data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageTitle>Analytics</PageTitle>
      
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Inventory Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${inventoryValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground">Estimated value of all items in stock</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Stock Units</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStockUnits.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Total number of individual items in stock</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top Selling Products</CardTitle>
            <CardDescription>Your most popular products by units sold.</CardDescription>
          </CardHeader>
          <CardContent>
             {topSellingProducts.length > 0 ? (
              <ScrollArea className="h-[350px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead className="text-right">Units Sold</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {topSellingProducts.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell className="text-right">{product.quantitySold}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
             ) : (
                <div className="flex flex-col items-center justify-center h-[350px] text-center">
                    <TrendingUp className="h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No sales data available yet.</p>
                    <p className="text-xs text-muted-foreground">Your top products will appear here once you make some sales.</p>
                </div>
             )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Sales by Category</CardTitle>
            <CardDescription>Revenue distribution across your product categories.</CardDescription>
          </CardHeader>
          <CardContent>
            {salesByCategory.length > 0 ? (
                <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                    <Pie
                    data={salesByCategory}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={120}
                    fill="#8884d8"
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                    {salesByCategory.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => `$${value.toFixed(2)}`} />
                    <Legend />
                </PieChart>
                </ResponsiveContainer>
            ) : (
                 <div className="flex flex-col items-center justify-center h-[350px] text-center">
                    <BarChart3 className="h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No category sales data yet.</p>
                    <p className="text-xs text-muted-foreground">Category performance will be shown here.</p>
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

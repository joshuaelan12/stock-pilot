'use client';

import { DollarSign, PackageSearch, ShoppingCart, TrendingUp, ListChecks, AlertTriangle } from 'lucide-react';
import PageTitle from '@/components/page-title';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import type { DailySale, Transaction, StockLevel } from '@/types';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart"
import { BarChart, CartesianGrid, XAxis, Bar, YAxis, LineChart, Line, ResponsiveContainer } from "recharts"
import { ChartConfig } from "@/components/ui/chart";
import { cn } from '@/lib/utils';

const mockDailySales: DailySale[] = [
  { date: '2024-07-01', totalRevenue: 1250.75, itemsSold: 30 },
  { date: '2024-07-02', totalRevenue: 980.50, itemsSold: 22 },
  { date: '2024-07-03', totalRevenue: 1500.00, itemsSold: 45 },
  { date: '2024-07-04', totalRevenue: 1100.20, itemsSold: 28 },
  { date: '2024-07-05', totalRevenue: 1850.90, itemsSold: 55 },
  { date: '2024-07-06', totalRevenue: 1320.00, itemsSold: 35 },
  { date: '2024-07-07', totalRevenue: 1600.50, itemsSold: 40 },
];

const salesChartConfig = {
  totalRevenue: {
    label: "Revenue",
    color: "hsl(var(--chart-1))",
  },
  itemsSold: {
    label: "Items Sold",
    color: "hsl(var(--chart-2))",
  },
} satisfies ChartConfig;


const mockTransactions: Transaction[] = [
  { id: '1', productName: 'Organic Coffee Beans', quantity: 2, type: 'sale', amount: 30.00, timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString() },
  { id: '2', productName: 'Artisan Bread Loaf', quantity: 1, type: 'sale', amount: 7.50, timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString() },
  { id: '3', productName: 'Organic Coffee Beans', quantity: 50, type: 'restock', amount: 0, timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString() },
  { id: '4', productName: 'Gourmet Cheese Selection', quantity: 1, type: 'sale', amount: 25.00, timestamp: new Date(Date.now() - 1000 * 60 * 75).toISOString() },
];

const mockStockLevels: StockLevel[] = [
  { productId: 'P001', productName: 'Organic Coffee Beans', currentStock: 75, lowStockThreshold: 20, status: 'In Stock' },
  { productId: 'P002', productName: 'Artisan Bread Loaf', currentStock: 8, lowStockThreshold: 10, status: 'Low Stock' },
  { productId: 'P003', productName: 'Gourmet Cheese Selection', currentStock: 15, lowStockThreshold: 5, status: 'In Stock' },
  { productId: 'P004', productName: 'Imported Olive Oil', currentStock: 0, lowStockThreshold: 8, status: 'Out of Stock' },
];

export default function DashboardPage() {
  const totalRevenue = mockDailySales.reduce((sum, item) => sum + item.totalRevenue, 0);
  const totalItemsSold = mockDailySales.reduce((sum, item) => sum + item.itemsSold, 0);
  const activeProducts = mockStockLevels.filter(p => p.currentStock > 0).length;

  return (
    <div className="space-y-6">
      <PageTitle>Dashboard</PageTitle>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground">+5.2% from last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Items Sold</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalItemsSold.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">+12.1% from last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Products</CardTitle>
            <PackageSearch className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeProducts}</div>
            <p className="text-xs text-muted-foreground">{mockStockLevels.length} total products</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Daily Sales Overview</CardTitle>
            <CardDescription>Revenue and items sold over the last 7 days.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={salesChartConfig} className="h-[300px] w-full">
              <LineChart data={mockDailySales} margin={{ left: 12, right: 12, top: 5, bottom: 5 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  tickLine={false}
                  axisLine={false}
                  padding={{ left: 20, right: 20 }}
                />
                <YAxis yAxisId="left" stroke="hsl(var(--chart-1))" />
                <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--chart-2))" />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Line yAxisId="left" type="monotone" dataKey="totalRevenue" stroke="var(--color-totalRevenue)" strokeWidth={2} dot={false} />
                <Line yAxisId="right" type="monotone" dataKey="itemsSold" stroke="var(--color-itemsSold)" strokeWidth={2} dot={false} />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Stock Levels</CardTitle>
            <CardDescription>Current inventory status for key products.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {mockStockLevels.slice(0, 4).map(item => (
              <div key={item.productId} className="space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{item.productName}</span>
                  <Badge variant={
                    item.status === 'Out of Stock' ? 'destructive' :
                    item.status === 'Low Stock' ? 'secondary' : 'default'
                  } className="text-xs">
                    {item.status === 'Low Stock' && <AlertTriangle className="h-3 w-3 mr-1" />}
                    {item.currentStock} units
                  </Badge>
                </div>
                <Progress 
                  value={(item.currentStock / (item.lowStockThreshold * 2 + (item.currentStock === 0 ? 1 : item.currentStock))) * 100} // Ensure divisor is not zero for progress
                  className={cn(
                    "h-2",
                    item.status === 'Out of Stock' && "bg-destructive/30 [&>div]:bg-destructive",
                    item.status === 'Low Stock' && "bg-amber-500/30 [&>div]:bg-amber-500"
                  )} 
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Latest sales and restock activities.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead className="text-center">Quantity</TableHead>
                <TableHead className="text-center">Type</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockTransactions.map(tx => (
                <TableRow key={tx.id}>
                  <TableCell className="font-medium">{tx.productName}</TableCell>
                  <TableCell className="text-center">{tx.quantity}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant={tx.type === 'sale' ? 'outline' : 'default'}>
                      {tx.type.charAt(0).toUpperCase() + tx.type.slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {tx.type === 'sale' ? `$${tx.amount.toFixed(2)}` : '-'}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground text-xs">
                    {new Date(tx.timestamp).toLocaleTimeString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

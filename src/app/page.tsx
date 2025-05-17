
'use client';

import PageTitle from '@/components/page-title';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart, CartesianGrid, XAxis, Bar, YAxis, LineChart, Line, ResponsiveContainer, Tooltip, Legend } from "recharts";
import type { DailySale, Transaction, StockLevel } from '@/types';
import { useEffect, useState } from 'react';
import { Package, TrendingUp, AlertTriangle, DollarSign } from 'lucide-react';

const mockDailySales: DailySale[] = [
  { date: '2024-05-01', totalRevenue: 1200, itemsSold: 50 },
  { date: '2024-05-02', totalRevenue: 1500, itemsSold: 65 },
  { date: '2024-05-03', totalRevenue: 900, itemsSold: 40 },
  { date: '2024-05-04', totalRevenue: 1800, itemsSold: 75 },
  { date: '2024-05-05', totalRevenue: 1600, itemsSold: 70 },
  { date: '2024-05-06', totalRevenue: 2100, itemsSold: 90 },
  { date: '2024-05-07', totalRevenue: 1750, itemsSold: 80 },
];

const mockStockLevels: StockLevel[] = [
  { productId: 'P001', productName: 'Organic Coffee Beans', currentStock: 75, lowStockThreshold: 20, status: 'In Stock' },
  { productId: 'P002', productName: 'Artisan Bread Loaf', currentStock: 8, lowStockThreshold: 10, status: 'Low Stock' },
  { productId: 'P003', productName: 'Gourmet Cheese Selection', currentStock: 15, lowStockThreshold: 10, status: 'In Stock' },
  { productId: 'P004', productName: 'Imported Olive Oil', currentStock: 0, lowStockThreshold: 5, status: 'Out of Stock' },
];

export default function DashboardPage() {
  // Placeholder for actual data fetching
  const [totalProducts, setTotalProducts] = useState(0);
  const [lowStockItems, setLowStockItems] = useState(0);
  const [outOfStockItems, setOutOfStockItems] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);

  useEffect(() => {
    // Simulate fetching data
    setTotalProducts(mockStockLevels.length);
    setLowStockItems(mockStockLevels.filter(item => item.status === 'Low Stock').length);
    setOutOfStockItems(mockStockLevels.filter(item => item.status === 'Out of Stock').length);
    setTotalRevenue(mockDailySales.reduce((sum, sale) => sum + sale.totalRevenue, 0));
  }, []);

  return (
    <div className="space-y-6">
      <PageTitle>Dashboard</PageTitle>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue (Last 7 Days)</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">+20.1% from last month (mock)</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalProducts}</div>
            <p className="text-xs text-muted-foreground">Across all categories</p>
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
            <CardTitle className="text-sm font-medium">Out of Stock</CardTitle>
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
            <CardTitle>Sales Overview (Last 7 Days)</CardTitle>
            <CardDescription>Revenue per day.</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={mockDailySales}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} />
                <YAxis />
                <Tooltip formatter={(value: number) => [`$${value.toLocaleString()}`, "Revenue"]} />
                <Legend />
                <Bar dataKey="totalRevenue" fill="var(--color-primary)" name="Revenue" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Items Sold (Last 7 Days)</CardTitle>
            <CardDescription>Number of items sold per day.</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={mockDailySales}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} />
                <YAxis />
                <Tooltip formatter={(value: number) => [value, "Items Sold"]} />
                <Legend />
                <Line type="monotone" dataKey="itemsSold" stroke="var(--color-accent)" strokeWidth={2} name="Items Sold" dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

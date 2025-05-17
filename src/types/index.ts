
export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  stock: number;
  category?: string;
  imageUrl?: string;
  lastRestocked?: string; // ISO Date string
  salesVelocity?: number; // Units sold per day (example)
}

export interface Transaction {
  id: string;
  productName: string;
  quantity: number;
  type: 'sale' | 'restock' | 'adjustment';
  amount: number; // Total transaction amount for sales
  timestamp: string; // ISO Date string
}

export interface DailySale {
  date: string; // YYYY-MM-DD
  totalRevenue: number;
  itemsSold: number;
}

export interface StockLevel {
  productId: string;
  productName: string;
  currentStock: number;
  lowStockThreshold: number;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
}

export interface User {
  id: string;
  email: string;
  companyName?: string;
  password?: string; // Only for mock purposes, DO NOT store plain text passwords in real apps
}

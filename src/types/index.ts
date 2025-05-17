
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
  companyId: string; // Added for multi-tenancy
  dataAiHint?: string;
  lowStockThreshold?: number; // Added for low stock warnings
}

export interface Transaction {
  id: string;
  productName: string;
  quantity: number;
  type: 'sale' | 'restock' | 'adjustment';
  amount: number; // Total transaction amount for sales
  timestamp: string; // ISO Date string
  companyId: string; // Added for multi-tenancy
}

export interface DailySale {
  date: string; // YYYY-MM-DD
  totalRevenue: number;
  itemsSold: number;
  companyId: string; // Added for multi-tenancy
}

export interface StockLevel {
  productId: string;
  productName: string;
  currentStock: number;
  lowStockThreshold: number;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
  companyId: string; // Added for multi-tenancy
}

export interface User {
  id: string;
  email: string;
  companyName: string; // Ensure companyName is not optional
  password?: string; // Only for mock purposes, DO NOT store plain text passwords in real apps
  companyId: string; // Added for multi-tenancy
}


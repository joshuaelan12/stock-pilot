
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
  productId: string;
  productName: string;
  type: 'sale' | 'restock';
  quantity: number;
  amount?: number; // Total transaction amount for sales (optional for restock)
  timestamp: string; // ISO Date string
  companyId: string; 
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

// Represents the user profile data stored in Firestore
export interface UserProfile {
  uid: string;
  email: string | null;
  companyName: string;
  companyId: string;
  createdAt: string; // ISO Date string for when the profile was created
}

// Minimal user type for Firebase Auth interactions if needed,
// but UserProfile will be the primary type for app-level user data.
export interface User {
  uid: string; 
  email: string | null; 
}

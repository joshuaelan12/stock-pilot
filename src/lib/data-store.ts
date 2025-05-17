
import type { DailySale, Transaction } from '@/types';

// --- Start of HMR-Resilient Mock Daily Sales Store ---
declare global {
  // eslint-disable-next-line no-var
  var __mockDailySalesStore__: DailySale[] | undefined;
  // eslint-disable-next-line no-var
  var __mockTransactionsStore__: Transaction[] | undefined;
}

export let mockDailySales: DailySale[];
export let mockTransactions: Transaction[];

if (process.env.NODE_ENV === 'production') {
  mockDailySales = [
    // Initial production data if any, or empty.
  ];
  mockTransactions = [];
} else {
  if (!global.__mockDailySalesStore__) {
    // Initialize with some default data for development
    global.__mockDailySalesStore__ = [
      { date: '2024-07-01', totalRevenue: 120, itemsSold: 5, companyId: 'comp_alpha_corp_123' },
      { date: '2024-07-02', totalRevenue: 150, itemsSold: 6, companyId: 'comp_alpha_corp_123' },
      { date: '2024-07-01', totalRevenue: 90, itemsSold: 4, companyId: 'comp_beta_inc_456' },
    ];
  }
  mockDailySales = global.__mockDailySalesStore__;

  if (!global.__mockTransactionsStore__) {
    global.__mockTransactionsStore__ = [
        // Example initial transaction if needed for comp_alpha_corp_123
      { id: 'T001', productId: 'P001', productName: 'Organic Coffee Beans', type: 'sale', quantity: 2, amount: 30.00, timestamp: new Date(Date.now() - 86400000).toISOString(), companyId: 'comp_alpha_corp_123' },
      { id: 'T002', productId: 'P002', productName: 'Artisan Bread Loaf', type: 'restock', quantity: 10, timestamp: new Date(Date.now() - 172800000).toISOString(), companyId: 'comp_alpha_corp_123' },
    ];
  }
  mockTransactions = global.__mockTransactionsStore__;
}
// --- End of HMR-Resilient Mock Stores ---

// Helper function to log all sales data - useful for debugging
export async function logAllSales() {
  console.log("Current all mockDailySales:", JSON.stringify(mockDailySales, null, 2));
}

export async function logAllTransactions() {
  console.log("Current all mockTransactions:", JSON.stringify(mockTransactions, null, 2));
}

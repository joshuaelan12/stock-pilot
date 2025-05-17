
// Removed 'use server'; directive

import type { DailySale } from '@/types';

// --- Start of HMR-Resilient Mock Daily Sales Store ---
declare global {
  // eslint-disable-next-line no-var
  var __mockDailySalesStore__: DailySale[] | undefined;
}

export let mockDailySales: DailySale[];

if (process.env.NODE_ENV === 'production') {
  mockDailySales = [
    // Initial production data if any, or empty.
    // Example:
    // { date: '2024-05-01', totalRevenue: 1200, itemsSold: 50, companyId: 'comp_alpha_corp_123' },
    // { date: '2024-05-02', totalRevenue: 1500, itemsSold: 65, companyId: 'comp_alpha_corp_123' },
  ];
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
}
// --- End of HMR-Resilient Mock Daily Sales Store ---

// Helper function to log all sales data - useful for debugging
export async function logAllSales() {
  console.log("Current all mockDailySales:", JSON.stringify(mockDailySales, null, 2));
}


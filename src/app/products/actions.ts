
'use server';

import type { Product, Transaction, DailySale } from '@/types';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { mockDailySales, mockTransactions } from '@/lib/data-store'; 
import { format } from 'date-fns'; 

// Mock company IDs
const MOCK_COMPANY_ID_1 = 'comp_alpha_corp_123';
const MOCK_COMPANY_ID_2 = 'comp_beta_inc_456';


// --- Start of HMR-Resilient Mock Product Store ---
declare global {
  // eslint-disable-next-line no-var
  var __mockProducts__: Product[] | undefined;
}

let mockProducts: Product[];

if (process.env.NODE_ENV === 'production') {
  mockProducts = [
    { id: 'P001', name: 'Organic Coffee Beans', description: 'Fair-trade, single-origin Arabica beans.', price: 15.00, stock: 75, category: 'Beverages', imageUrl: 'https://placehold.co/400x300.png', dataAiHint: 'coffee beans', companyId: MOCK_COMPANY_ID_1, lowStockThreshold: 20 },
    { id: 'P002', name: 'Artisan Bread Loaf', description: 'Freshly baked sourdough bread.', price: 7.50, stock: 8, category: 'Bakery', imageUrl: 'https://placehold.co/400x300.png', dataAiHint: 'bread loaf', companyId: MOCK_COMPANY_ID_1, lowStockThreshold: 10 },
    { id: 'P003', name: 'Gourmet Cheese Selection', description: 'Assortment of fine imported cheeses.', price: 25.00, stock: 15, category: 'Dairy', imageUrl: 'https://placehold.co/400x300.png', dataAiHint: 'cheese', companyId: MOCK_COMPANY_ID_2, lowStockThreshold: 10 },
    { id: 'P004', name: 'Imported Olive Oil', description: 'Extra virgin olive oil from Italy.', price: 18.75, stock: 0, category: 'Pantry', imageUrl: 'https://placehold.co/400x300.png', dataAiHint: 'olive oil', companyId: MOCK_COMPANY_ID_2, lowStockThreshold: 5 },
  ];
} else {
  if (!global.__mockProducts__) {
    global.__mockProducts__ = [
      { id: 'P001', name: 'Organic Coffee Beans', description: 'Fair-trade, single-origin Arabica beans.', price: 15.00, stock: 75, category: 'Beverages', imageUrl: 'https://placehold.co/400x300.png', dataAiHint: 'coffee beans', companyId: MOCK_COMPANY_ID_1, lowStockThreshold: 20 },
      { id: 'P002', name: 'Artisan Bread Loaf', description: 'Freshly baked sourdough bread.', price: 7.50, stock: 8, category: 'Bakery', imageUrl: 'https://placehold.co/400x300.png', dataAiHint: 'bread loaf', companyId: MOCK_COMPANY_ID_1, lowStockThreshold: 10 },
      { id: 'P003', name: 'Gourmet Cheese Selection', description: 'Assortment of fine imported cheeses.', price: 25.00, stock: 15, category: 'Dairy', imageUrl: 'https://placehold.co/400x300.png', dataAiHint: 'cheese', companyId: MOCK_COMPANY_ID_2, lowStockThreshold: 10 },
      { id: 'P004', name: 'Imported Olive Oil', description: 'Extra virgin olive oil from Italy.', price: 18.75, stock: 0, category: 'Pantry', imageUrl: 'https://placehold.co/400x300.png', dataAiHint: 'olive oil', companyId: MOCK_COMPANY_ID_2, lowStockThreshold: 5 },
    ];
  }
  mockProducts = global.__mockProducts__;
}
// --- End of HMR-Resilient Mock Product Store ---

const productSchema = z.object({
  id: z.string().optional(), 
  name: z.string().min(1, 'Product name is required'),
  description: z.string().optional(),
  price: z.coerce.number().positive('Price must be positive'),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  category: z.string().optional(),
  imageUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  dataAiHint: z.string().optional(),
  lowStockThreshold: z.coerce.number().int().min(0, 'Low stock threshold cannot be negative').optional(),
});

const stockAdjustmentSchema = z.object({
  productId: z.string().min(1, 'Product ID is required.'),
  quantity: z.coerce.number().int().positive('Quantity must be a positive integer.'),
});


export async function getProducts(companyId: string): Promise<Product[]> {
  try {
    if (!companyId || !companyId.startsWith('comp_')) {
        console.warn(`getProducts called with invalid companyId: ${companyId}`);
        return [];
    }
    await new Promise(resolve => setTimeout(resolve, 500));
    console.log(`Fetching products for companyId: ${companyId}`);
    const companyProducts = mockProducts.filter(p => p.companyId === companyId);
    console.log(`Found ${companyProducts.length} products for companyId ${companyId}:`, companyProducts.map(p => ({ name: p.name, stock: p.stock, lowStockThreshold: p.lowStockThreshold })));
    return companyProducts;
  } catch (error) {
    console.error(`Error in getProducts for companyId ${companyId}:`, error);
    return []; 
  }
}

export async function addProduct(formData: FormData, companyId: string) {
  try {
    if (!companyId) {
      return { success: false, errors: { form: ['Company ID is missing. Cannot add product.'] } };
    }
    const rawFormData = Object.fromEntries(formData.entries());
    const validation = productSchema.safeParse(rawFormData);

    if (!validation.success) {
      return { success: false, errors: validation.error.flatten().fieldErrors };
    }
    
    const newProductData = validation.data;
    const newProduct: Product = {
      ...newProductData,
      id: `P${String(Date.now()).slice(-4)}${String(Math.floor(Math.random()*90)+10)}`,
      price: Number(newProductData.price),
      stock: Number(newProductData.stock),
      lowStockThreshold: newProductData.lowStockThreshold !== undefined ? Number(newProductData.lowStockThreshold) : 10, 
      imageUrl: newProductData.imageUrl || 'https://placehold.co/400x300.png',
      dataAiHint: newProductData.dataAiHint || newProductData.name.split(' ').slice(0,2).join(' ').toLowerCase(),
      companyId: companyId, 
    };

    mockProducts.push(newProduct);
    console.log(`Product added for company ${companyId}:`, newProduct);
    revalidatePath('/products');
    revalidatePath('/'); 
    return { success: true, product: newProduct };
  } catch (e: any) {
    console.error("INTERNAL SERVER ERROR in addProduct:", e);
    return { success: false, errors: { form: ['An unexpected server error occurred. Please try again.'] } };
  }
}

export async function updateProduct(formData: FormData, companyId: string) {
  try {
    if (!companyId) {
      return { success: false, errors: { form: ['Company ID is missing. Cannot update product.'] } };
    }
    const rawFormData = Object.fromEntries(formData.entries());
    const validation = productSchema.safeParse(rawFormData);

    if (!validation.success || !validation.data.id) {
      return { success: false, errors: validation.error?.flatten().fieldErrors || {id: ['Product ID is missing']} };
    }

    const updatedProductData = validation.data;
    const productIndex = mockProducts.findIndex(p => p.id === updatedProductData.id);

    if (productIndex === -1) {
      return { success: false, errors: { form: ['Product not found'] } };
    }

    if (mockProducts[productIndex].companyId !== companyId) {
      return { success: false, errors: { form: ['Unauthorized: Product does not belong to this company.'] } };
    }

    mockProducts[productIndex] = {
      ...mockProducts[productIndex],
      ...updatedProductData,
      price: Number(updatedProductData.price),
      stock: Number(updatedProductData.stock),
      lowStockThreshold: updatedProductData.lowStockThreshold !== undefined ? Number(updatedProductData.lowStockThreshold) : mockProducts[productIndex].lowStockThreshold,
      imageUrl: updatedProductData.imageUrl || mockProducts[productIndex].imageUrl,
      dataAiHint: updatedProductData.dataAiHint || mockProducts[productIndex].dataAiHint || updatedProductData.name.split(' ').slice(0,2).join(' ').toLowerCase(),
      companyId: companyId, 
    };
    
    console.log(`Product updated for company ${companyId}:`, mockProducts[productIndex]);
    revalidatePath('/products');
    revalidatePath('/'); 
    return { success: true, product: mockProducts[productIndex] };
  } catch (e: any) {
    console.error("INTERNAL SERVER ERROR in updateProduct:", e);
    return { success: false, errors: { form: ['An unexpected server error occurred. Please try again.'] } };
  }
}

export async function deleteProduct(productId: string, companyId: string) {
  try {
    if (!companyId) {
      return { success: false, errors: { form: ['Company ID is missing. Cannot delete product.'] } };
    }
    const productIndex = mockProducts.findIndex(p => p.id === productId);
    if (productIndex === -1) {
      return { success: false, errors: { form: ['Product not found'] } };
    }

    if (mockProducts[productIndex].companyId !== companyId) {
      return { success: false, errors: { form: ['Unauthorized: Product does not belong to this company.'] } };
    }

    mockProducts.splice(productIndex, 1);
    console.log(`Product ${productId} deleted for company ${companyId}`);
    revalidatePath('/products');
    revalidatePath('/'); 
    return { success: true };
  } catch (e: any) {
    console.error("INTERNAL SERVER ERROR in deleteProduct:", e);
    return { success: false, errors: { form: ['An unexpected server error occurred. Please try again.'] } };
  }
}

export async function sellProduct(formData: FormData, companyId: string) {
  try {
    if (!companyId) {
      return { success: false, errors: { form: ['Company ID is missing.'] } };
    }
    const rawFormData = Object.fromEntries(formData.entries());
    const validation = stockAdjustmentSchema.safeParse(rawFormData);

    if (!validation.success) {
      return { success: false, errors: validation.error.flatten().fieldErrors };
    }

    const { productId, quantity } = validation.data;
    const productIndex = mockProducts.findIndex(p => p.id === productId);

    if (productIndex === -1) {
      return { success: false, errors: { form: ['Product not found.'] } };
    }
    const product = mockProducts[productIndex];
    if (product.companyId !== companyId) {
      return { success: false, errors: { form: ['Unauthorized: Product does not belong to this company.'] } };
    }
    if (product.stock < quantity) {
      return { success: false, errors: { quantity: ['Cannot sell more than available stock.'] } };
    }

    product.stock -= quantity;
    console.log(`Sold ${quantity} of ${product.name} for company ${companyId}. New stock: ${product.stock}`);
    
    const today = format(new Date(), 'yyyy-MM-dd');
    const saleAmount = quantity * product.price;

    let todaySaleEntry = mockDailySales.find(sale => sale.date === today && sale.companyId === companyId);

    if (todaySaleEntry) {
      todaySaleEntry.itemsSold += quantity;
      todaySaleEntry.totalRevenue += saleAmount;
    } else {
      mockDailySales.push({
        date: today,
        itemsSold: quantity,
        totalRevenue: saleAmount,
        companyId: companyId,
      });
    }
    
    const transaction: Transaction = {
      id: `T${String(Date.now()).slice(-5)}${String(Math.floor(Math.random()*900)+100)}`,
      productId: product.id,
      productName: product.name,
      type: 'sale',
      quantity: quantity,
      amount: saleAmount,
      timestamp: new Date().toISOString(),
      companyId: companyId,
    };
    mockTransactions.push(transaction);
    console.log(`Transaction recorded for company ${companyId}:`, transaction);
    
    revalidatePath('/products');
    revalidatePath('/');
    return { success: true, product: product };
  } catch (e: any) {
    console.error("INTERNAL SERVER ERROR in sellProduct:", e);
    return { success: false, errors: { form: ['An unexpected server error occurred. Please try again.'] } };
  }
}

export async function restockProduct(formData: FormData, companyId: string) {
  try {
    if (!companyId) {
      return { success: false, errors: { form: ['Company ID is missing.'] } };
    }
    const rawFormData = Object.fromEntries(formData.entries());
    const validation = stockAdjustmentSchema.safeParse(rawFormData);

    if (!validation.success) {
      return { success: false, errors: validation.error.flatten().fieldErrors };
    }

    const { productId, quantity } = validation.data;
    const productIndex = mockProducts.findIndex(p => p.id === productId);

    if (productIndex === -1) {
      return { success: false, errors: { form: ['Product not found.'] } };
    }
    
    const product = mockProducts[productIndex];
    if (product.companyId !== companyId) {
      return { success: false, errors: { form: ['Unauthorized: Product does not belong to this company.'] } };
    }

    product.stock += quantity;
    console.log(`Restocked ${quantity} of ${product.name} for company ${companyId}. New stock: ${product.stock}`);
    
    const transaction: Transaction = {
      id: `T${String(Date.now()).slice(-5)}${String(Math.floor(Math.random()*900)+100)}`,
      productId: product.id,
      productName: product.name,
      type: 'restock',
      quantity: quantity,
      timestamp: new Date().toISOString(),
      companyId: companyId,
    };
    mockTransactions.push(transaction);
    console.log(`Transaction recorded for company ${companyId}:`, transaction);

    revalidatePath('/products');
    revalidatePath('/');
    return { success: true, product: product };
  } catch (e: any) {
    console.error("INTERNAL SERVER ERROR in restockProduct:", e);
    return { success: false, errors: { form: ['An unexpected server error occurred. Please try again.'] } };
  }
}

export async function getTransactions(companyId: string): Promise<Transaction[]> {
  try {
    if (!companyId || !companyId.startsWith('comp_')) {
        console.warn(`getTransactions called with invalid companyId: ${companyId}`);
        return [];
    }
    await new Promise(resolve => setTimeout(resolve, 200));
    const companyTransactions = mockTransactions
      .filter(transaction => transaction.companyId === companyId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return companyTransactions;
  } catch (error) {
    console.error(`Error in getTransactions for companyId ${companyId}:`, error);
    return [];
  }
}

export async function getDailySales(companyId: string): Promise<DailySale[]> {
  try {
    if (!companyId || !companyId.startsWith('comp_')) {
        console.warn(`getDailySales called with invalid companyId: ${companyId}`);
        return [];
    }
    await new Promise(resolve => setTimeout(resolve, 200));
    const companySales = mockDailySales.filter(sale => sale.companyId === companyId);
    return companySales;
  } catch (error) {
    console.error(`Error in getDailySales for companyId ${companyId}:`, error);
    return [];
  }
}
    
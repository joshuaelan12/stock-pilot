
'use server';

import type { Product, Transaction, DailySale } from '@/types';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/firebase'; // Import Firestore instance
import { 
  collection, 
  doc, 
  addDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  query, 
  where,
  getDoc
} from 'firebase/firestore';
import { mockDailySales, mockTransactions } from '@/lib/data-store'; 
import { format } from 'date-fns'; 

// --- Mock Product Store is REMOVED ---

const productSchema = z.object({
  id: z.string().optional(), 
  name: z.string().min(1, 'Product name is required'),
  description: z.string().optional(),
  price: z.coerce.number().positive('Price must be positive'),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  category: z.string().optional(),
  imageUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  dataAiHint: z.string().optional(), // Kept for potential future use, will be saved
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
    console.log(`Fetching products from Firestore for companyId: ${companyId}`);
    const productsRef = collection(db, "companies", companyId, "products");
    const querySnapshot = await getDocs(productsRef);
    const companyProducts: Product[] = [];
    querySnapshot.forEach((docSnap) => {
      companyProducts.push({ 
        id: docSnap.id, 
        ...docSnap.data(),
        companyId: companyId // Ensure companyId is part of the product object
      } as Product);
    });
    console.log(`Found ${companyProducts.length} products for companyId ${companyId}`);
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
    
    const { id, ...newProductData } = validation.data; // Exclude 'id' as Firestore will generate it

    const productToSave = {
      ...newProductData,
      price: Number(newProductData.price),
      stock: Number(newProductData.stock),
      lowStockThreshold: newProductData.lowStockThreshold !== undefined ? Number(newProductData.lowStockThreshold) : 10, 
      imageUrl: newProductData.imageUrl || 'https://placehold.co/400x300.png',
      dataAiHint: newProductData.dataAiHint || newProductData.name.split(' ').slice(0,2).join(' ').toLowerCase(),
      companyId: companyId, 
    };

    const productsRef = collection(db, "companies", companyId, "products");
    const docRef = await addDoc(productsRef, productToSave);
    
    const newProduct: Product = {
      id: docRef.id,
      ...productToSave
    } as Product;

    console.log(`Product added to Firestore for company ${companyId}:`, newProduct);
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

    const { id: productId, ...updatedProductData } = validation.data;
    
    const productRef = doc(db, "companies", companyId, "products", productId);

    // Optional: Verify product belongs to company before update (good for security if rules are not strict)
    // const docSnap = await getDoc(productRef);
    // if (!docSnap.exists() || docSnap.data()?.companyId !== companyId) {
    //   return { success: false, errors: { form: ['Product not found or unauthorized.'] } };
    // }
    
    const productToUpdate = {
        ...updatedProductData,
        price: Number(updatedProductData.price),
        stock: Number(updatedProductData.stock),
        lowStockThreshold: updatedProductData.lowStockThreshold !== undefined ? Number(updatedProductData.lowStockThreshold) : 10, // Keep existing if undefined
        imageUrl: updatedProductData.imageUrl || 'https://placehold.co/400x300.png', // Keep existing if empty
        dataAiHint: updatedProductData.dataAiHint || updatedProductData.name.split(' ').slice(0,2).join(' ').toLowerCase(), // Keep existing if empty
        companyId: companyId, // Ensure companyId is part of the update
    };


    await updateDoc(productRef, productToUpdate);
    
    const updatedProduct: Product = {
      id: productId,
      ...productToUpdate
    } as Product;
    
    console.log(`Product updated in Firestore for company ${companyId}:`, updatedProduct);
    revalidatePath('/products');
    revalidatePath('/'); 
    return { success: true, product: updatedProduct };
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
    if (!productId) {
      return { success: false, errors: { form: ['Product ID is missing.']}};
    }

    const productRef = doc(db, "companies", companyId, "products", productId);
    // Optional: Verify product exists and belongs to company before delete
    // const docSnap = await getDoc(productRef);
    // if (!docSnap.exists() || docSnap.data()?.companyId !== companyId) {
    //   return { success: false, errors: { form: ['Product not found or unauthorized.'] } };
    // }

    await deleteDoc(productRef);
    console.log(`Product ${productId} deleted from Firestore for company ${companyId}`);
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
    const productRef = doc(db, "companies", companyId, "products", productId);
    const docSnap = await getDoc(productRef);

    if (!docSnap.exists()) {
      return { success: false, errors: { form: ['Product not found.'] } };
    }
    
    const product = { id: docSnap.id, ...docSnap.data() } as Product;
    if (product.companyId !== companyId) { // Should not happen if path is correct, but good check
      return { success: false, errors: { form: ['Unauthorized: Product does not belong to this company.'] } };
    }
    if (product.stock < quantity) {
      return { success: false, errors: { quantity: ['Cannot sell more than available stock.'] } };
    }

    const newStock = product.stock - quantity;
    await updateDoc(productRef, { stock: newStock });
    product.stock = newStock; // Update local copy for return

    console.log(`Sold ${quantity} of ${product.name} for company ${companyId}. New stock in Firestore: ${newStock}`);
    
    // Transaction and DailySales still use mock data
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
    console.log(`Mock transaction recorded for company ${companyId}:`, transaction);
    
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
    const productRef = doc(db, "companies", companyId, "products", productId);
    const docSnap = await getDoc(productRef);

    if (!docSnap.exists()) {
      return { success: false, errors: { form: ['Product not found.'] } };
    }
    
    const product = { id: docSnap.id, ...docSnap.data() } as Product;
    if (product.companyId !== companyId) { // Defensive check
      return { success: false, errors: { form: ['Unauthorized: Product does not belong to this company.'] } };
    }

    const newStock = product.stock + quantity;
    await updateDoc(productRef, { stock: newStock });
    product.stock = newStock; // Update local copy for return

    console.log(`Restocked ${quantity} of ${product.name} for company ${companyId}. New stock in Firestore: ${newStock}`);
    
    // Transaction still uses mock data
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
    console.log(`Mock transaction recorded for company ${companyId}:`, transaction);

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
    // This function still uses mock data as per current scope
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
    // This function still uses mock data as per current scope
    if (!companyId || !companyId.startsWith('comp_')) {
        console.warn(`getDailySales called with invalid companyId: ${companyId}`);
        return [];
    }
    await new Promise(resolve => setTimeout(resolve, 200));
    const companySales = mockDailySales.filter(sale => sale.companyId === companyId);
    return companySales;
  } catch (error)
 {
    console.error(`Error in getDailySales for companyId ${companyId}:`, error);
    return [];
  }
}
    

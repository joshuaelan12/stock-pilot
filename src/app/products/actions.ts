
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
  orderBy, 
  Timestamp, 
  getDoc,
  setDoc, // Added for setting daily sales doc
  FieldValue // Added for incrementing sales figures
} from 'firebase/firestore';
import { format } from 'date-fns'; 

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
    console.log(`Fetching products from Firestore for companyId: ${companyId}`);
    const productsRef = collection(db, "companies", companyId, "products");
    const querySnapshot = await getDocs(productsRef);
    const companyProducts: Product[] = [];
    querySnapshot.forEach((docSnap) => {
      companyProducts.push({ 
        id: docSnap.id, 
        ...docSnap.data(),
        companyId: companyId 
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
    
    const { id, ...newProductData } = validation.data; 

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
    
    const productToUpdate = {
        ...updatedProductData,
        price: Number(updatedProductData.price),
        stock: Number(updatedProductData.stock),
        lowStockThreshold: updatedProductData.lowStockThreshold !== undefined ? Number(updatedProductData.lowStockThreshold) : 10,
        imageUrl: updatedProductData.imageUrl || 'https://placehold.co/400x300.png', 
        dataAiHint: updatedProductData.dataAiHint || updatedProductData.name.split(' ').slice(0,2).join(' ').toLowerCase(),
        companyId: companyId, 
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
    if (product.companyId !== companyId) { 
      return { success: false, errors: { form: ['Unauthorized: Product does not belong to this company.'] } };
    }
    if (product.stock < quantity) {
      return { success: false, errors: { quantity: ['Cannot sell more than available stock.'] } };
    }

    const newStock = product.stock - quantity;
    await updateDoc(productRef, { stock: newStock });
    product.stock = newStock; 

    console.log(`Sold ${quantity} of ${product.name} for company ${companyId}. New stock in Firestore: ${newStock}`);
    
    // Create Firestore transaction
    const saleAmount = quantity * product.price;
    const transactionData = {
      productId: product.id,
      productName: product.name,
      type: 'sale',
      quantity: quantity,
      amount: saleAmount,
      timestamp: Timestamp.now(), 
      companyId: companyId,
    };
    const transactionsRef = collection(db, "companies", companyId, "transactions");
    await addDoc(transactionsRef, transactionData);
    console.log(`Sale transaction recorded in Firestore for company ${companyId}:`, transactionData);

    // Update DailySales in Firestore
    const todayDateString = format(new Date(), 'yyyy-MM-dd');
    const dailySaleRef = doc(db, "companies", companyId, "dailySales", todayDateString);
    
    await setDoc(dailySaleRef, {
      date: todayDateString,
      itemsSold: FieldValue.increment(quantity),
      totalRevenue: FieldValue.increment(saleAmount),
      companyId: companyId,
    }, { merge: true }); // Use merge: true to create or update
    console.log(`Daily sale for ${todayDateString} updated in Firestore for company ${companyId}.`);
    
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
    if (product.companyId !== companyId) { 
      return { success: false, errors: { form: ['Unauthorized: Product does not belong to this company.'] } };
    }

    const newStock = product.stock + quantity;
    await updateDoc(productRef, { stock: newStock });
    product.stock = newStock; 

    console.log(`Restocked ${quantity} of ${product.name} for company ${companyId}. New stock in Firestore: ${newStock}`);
    
    const transactionData = {
      productId: product.id,
      productName: product.name,
      type: 'restock',
      quantity: quantity,
      timestamp: Timestamp.now(), 
      companyId: companyId,
    };
    const transactionsRef = collection(db, "companies", companyId, "transactions");
    await addDoc(transactionsRef, transactionData);
    console.log(`Restock transaction recorded in Firestore for company ${companyId}:`, transactionData);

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
    console.log(`Fetching transactions from Firestore for companyId: ${companyId}`);
    const transactionsRef = collection(db, "companies", companyId, "transactions");
    const q = query(transactionsRef, orderBy("timestamp", "desc"));
    const querySnapshot = await getDocs(q);
    
    const companyTransactions: Transaction[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      companyTransactions.push({ 
        id: docSnap.id, 
        ...data,
        timestamp: (data.timestamp as Timestamp).toDate().toISOString(), 
        companyId: companyId 
      } as Transaction);
    });
    console.log(`Found ${companyTransactions.length} transactions for companyId ${companyId} from Firestore.`);
    return companyTransactions;
  } catch (error) {
    console.error(`Error in getTransactions for companyId ${companyId} from Firestore:`, error);
    return [];
  }
}

export async function getDailySales(companyId: string): Promise<DailySale[]> {
  try {
    if (!companyId || !companyId.startsWith('comp_')) {
        console.warn(`getDailySales called with invalid companyId: ${companyId}`);
        return [];
    }
    console.log(`Fetching daily sales from Firestore for companyId: ${companyId}`);
    const dailySalesRef = collection(db, "companies", companyId, "dailySales");
    // Order by date (which is the document ID, a string 'YYYY-MM-DD')
    const q = query(dailySalesRef, orderBy(doc(db, "").id, "asc")); // Firestore orders document IDs lexicographically
    
    const querySnapshot = await getDocs(q);
    
    const companyDailySales: DailySale[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      companyDailySales.push({ 
        // id is the date string itself, which matches the 'date' field in DailySale type
        date: docSnap.id, 
        totalRevenue: data.totalRevenue,
        itemsSold: data.itemsSold,
        companyId: data.companyId,
      } as DailySale);
    });
    console.log(`Found ${companyDailySales.length} daily sales records for companyId ${companyId} from Firestore.`);
    // Ensure the data is sorted by date string for consistent chart display if Firestore's ID ordering isn't sufficient for all cases
    companyDailySales.sort((a, b) => a.date.localeCompare(b.date));
    return companyDailySales;
  } catch (error) {
    console.error(`Error in getDailySales for companyId ${companyId} from Firestore:`, error);
    return [];
  }
}

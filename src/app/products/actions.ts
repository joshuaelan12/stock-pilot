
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
  setDoc, 
  FieldValue 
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
      const data = docSnap.data();
      companyProducts.push({ 
        id: docSnap.id, 
        name: data.name,
        description: data.description,
        price: data.price,
        stock: data.stock,
        category: data.category,
        imageUrl: data.imageUrl,
        lastRestocked: data.lastRestocked, // Assuming it's stored as ISO string or undefined
        salesVelocity: data.salesVelocity,
        companyId: data.companyId,
        dataAiHint: data.dataAiHint,
        lowStockThreshold: data.lowStockThreshold,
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
      name: productToSave.name,
      description: productToSave.description,
      price: productToSave.price,
      stock: productToSave.stock,
      category: productToSave.category,
      imageUrl: productToSave.imageUrl,
      companyId: productToSave.companyId,
      dataAiHint: productToSave.dataAiHint,
      lowStockThreshold: productToSave.lowStockThreshold,
    };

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
      name: productToUpdate.name,
      description: productToUpdate.description,
      price: productToUpdate.price,
      stock: productToUpdate.stock,
      category: productToUpdate.category,
      imageUrl: productToUpdate.imageUrl,
      companyId: productToUpdate.companyId,
      dataAiHint: productToUpdate.dataAiHint,
      lowStockThreshold: productToUpdate.lowStockThreshold,
    };
    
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
  const rawFormData = Object.fromEntries(formData.entries());
  const validation = stockAdjustmentSchema.safeParse(rawFormData);

  if (!validation.success) {
    return { success: false, errors: validation.error.flatten().fieldErrors };
  }
  const { productId, quantity } = validation.data;

  try {
    if (!companyId) {
      return { success: false, errors: { form: ['Company ID is missing.'] } };
    }
    
    const productRef = doc(db, "companies", companyId, "products", productId);
    const docSnap = await getDoc(productRef);

    if (!docSnap.exists()) {
      return { success: false, errors: { form: ['Product not found.'] } };
    }
    
    const productData = docSnap.data() as Omit<Product, 'id'>; // Get product data
    if (productData.companyId !== companyId) { 
      return { success: false, errors: { form: ['Unauthorized: Product does not belong to this company.'] } };
    }
    if (productData.stock < quantity) {
      return { success: false, errors: { quantity: ['Cannot sell more than available stock.'] } };
    }

    const newStock = productData.stock - quantity;
    await updateDoc(productRef, { stock: newStock });
    
    console.log(`Sold ${quantity} of ${productData.name} for company ${companyId}. New stock in Firestore: ${newStock}`);
    
    const saleAmount = quantity * productData.price;
    const transactionData = {
      productId: productId,
      productName: productData.name,
      type: 'sale',
      quantity: quantity,
      amount: saleAmount,
      timestamp: Timestamp.now(), 
      companyId: companyId,
    };
    const transactionsRef = collection(db, "companies", companyId, "transactions");
    await addDoc(transactionsRef, transactionData);
    console.log(`Sale transaction recorded in Firestore for company ${companyId}:`, transactionData);

    const todayDateString = format(new Date(), 'yyyy-MM-dd');
    const dailySaleRef = doc(db, "companies", companyId, "dailySales", todayDateString);
    
    await setDoc(dailySaleRef, {
      date: todayDateString, // Though ID is date, useful to have it in data too
      itemsSold: FieldValue.increment(quantity),
      totalRevenue: FieldValue.increment(saleAmount),
      companyId: companyId,
    }, { merge: true }); 
    console.log(`Daily sale for ${todayDateString} updated in Firestore for company ${companyId}.`);
    
    const returnableProduct: Product = {
        id: productId,
        name: productData.name,
        description: productData.description,
        price: productData.price,
        stock: newStock, // Use the newStock value
        category: productData.category,
        imageUrl: productData.imageUrl,
        lastRestocked: productData.lastRestocked,
        salesVelocity: productData.salesVelocity,
        companyId: productData.companyId,
        dataAiHint: productData.dataAiHint,
        lowStockThreshold: productData.lowStockThreshold,
      };

    revalidatePath('/products');
    revalidatePath('/');
    return { success: true, product: returnableProduct };
  } catch (e: any)
{
    console.error(`INTERNAL SERVER ERROR in sellProduct for company ${companyId}, product ${productId}:`, e);
    return { success: false, errors: { form: ['An unexpected server error occurred. Please try again.'] } };
  }
}

export async function restockProduct(formData: FormData, companyId: string) {
  const rawFormData = Object.fromEntries(formData.entries());
  const validation = stockAdjustmentSchema.safeParse(rawFormData);

  if (!validation.success) {
    return { success: false, errors: validation.error.flatten().fieldErrors };
  }
  const { productId, quantity } = validation.data;

  try {
    if (!companyId) {
      return { success: false, errors: { form: ['Company ID is missing.'] } };
    }

    const productRef = doc(db, "companies", companyId, "products", productId);
    const docSnap = await getDoc(productRef);

    if (!docSnap.exists()) {
      return { success: false, errors: { form: ['Product not found.'] } };
    }
    
    const productData = docSnap.data() as Omit<Product, 'id'>;
    if (productData.companyId !== companyId) { 
      return { success: false, errors: { form: ['Unauthorized: Product does not belong to this company.'] } };
    }

    const newStock = productData.stock + quantity;
    await updateDoc(productRef, { stock: newStock });

    console.log(`Restocked ${quantity} of ${productData.name} for company ${companyId}. New stock in Firestore: ${newStock}`);
    
    const transactionData = {
      productId: productId,
      productName: productData.name,
      type: 'restock',
      quantity: quantity,
      timestamp: Timestamp.now(), 
      companyId: companyId,
    };
    const transactionsRef = collection(db, "companies", companyId, "transactions");
    await addDoc(transactionsRef, transactionData);
    console.log(`Restock transaction recorded in Firestore for company ${companyId}:`, transactionData);

    const returnableProduct: Product = {
        id: productId,
        name: productData.name,
        description: productData.description,
        price: productData.price,
        stock: newStock, // Use the newStock value
        category: productData.category,
        imageUrl: productData.imageUrl,
        lastRestocked: productData.lastRestocked,
        salesVelocity: productData.salesVelocity,
        companyId: productData.companyId,
        dataAiHint: productData.dataAiHint,
        lowStockThreshold: productData.lowStockThreshold,
      };

    revalidatePath('/products');
    revalidatePath('/');
    return { success: true, product: returnableProduct };
  } catch (e: any) {
    console.error(`INTERNAL SERVER ERROR in restockProduct for company ${companyId}, product ${productId}:`, e);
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
    // Order by timestamp descending
    const q = query(transactionsRef, orderBy("timestamp", "desc"));
    const querySnapshot = await getDocs(q);
    
    const companyTransactions: Transaction[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      companyTransactions.push({ 
        id: docSnap.id, 
        productId: data.productId,
        productName: data.productName,
        type: data.type,
        quantity: data.quantity,
        amount: data.amount,
        timestamp: (data.timestamp as Timestamp).toDate().toISOString(), 
        companyId: data.companyId 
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
    // Order by date (document ID) ascending
    const q = query(dailySalesRef, orderBy(doc(dailySalesRef, "").id, "asc")); // This is Firestore's way to order by document ID

    const querySnapshot = await getDocs(q);
    
    const companyDailySales: DailySale[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      companyDailySales.push({ 
        date: docSnap.id, // The document ID is the date string 'YYYY-MM-DD'
        totalRevenue: data.totalRevenue,
        itemsSold: data.itemsSold,
        companyId: data.companyId, // Should match currentCompanyId
      } as DailySale);
    });
    console.log(`Found ${companyDailySales.length} daily sales records for companyId ${companyId} from Firestore.`);
    // Already sorted by Firestore query (by document ID which is date)
    // companyDailySales.sort((a, b) => a.date.localeCompare(b.date)); // No longer strictly needed if Firestore orders correctly by ID
    return companyDailySales;
  } catch (error) {
    console.error(`Error in getDailySales for companyId ${companyId} from Firestore:`, error);
    return [];
  }
}


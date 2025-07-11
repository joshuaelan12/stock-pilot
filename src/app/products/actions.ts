
'use server';

import type { Product, Transaction, DailySale, UserProfile } from '@/types';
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
  // where, // No longer used directly here, but keep if future queries need it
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
      
      let isoLastRestocked: string | undefined = undefined;
      if (data.lastRestocked) {
        if (data.lastRestocked instanceof Timestamp) {
          isoLastRestocked = data.lastRestocked.toDate().toISOString();
        } else if (typeof data.lastRestocked === 'string') {
          isoLastRestocked = data.lastRestocked;
        }
      }

      companyProducts.push({ 
        id: docSnap.id, 
        name: data.name,
        description: data.description,
        price: data.price,
        stock: data.stock,
        category: data.category,
        imageUrl: data.imageUrl,
        lastRestocked: isoLastRestocked,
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
      // lastRestocked is not set on add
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
      // lastRestocked will be undefined here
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
        // lastRestocked is not updated through this form
    };

    await updateDoc(productRef, productToUpdate);
    
    const currentDoc = await getDoc(productRef);
    const currentData = currentDoc.data();
    let isoLastRestocked: string | undefined = undefined;
    if (currentData?.lastRestocked) {
        if (currentData.lastRestocked instanceof Timestamp) {
          isoLastRestocked = currentData.lastRestocked.toDate().toISOString();
        } else if (typeof currentData.lastRestocked === 'string') {
          isoLastRestocked = currentData.lastRestocked;
        }
    }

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
      lastRestocked: isoLastRestocked, // Preserve existing or undefined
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
  } catch (e: any)
   {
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
    
    const productData = docSnap.data() as Omit<Product, 'id'> & { lastRestocked?: Timestamp | string }; // Allow for Timestamp initially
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

    // Manual increment logic to avoid FieldValue which might cause issues
    const todayDateString = format(new Date(), 'yyyy-MM-dd');
    const dailySaleRef = doc(db, "companies", companyId, "dailySales", todayDateString);
    const dailySaleSnap = await getDoc(dailySaleRef);

    if (dailySaleSnap.exists()) {
      const currentData = dailySaleSnap.data();
      const newItemsSold = (currentData.itemsSold || 0) + quantity;
      const newTotalRevenue = (currentData.totalRevenue || 0) + saleAmount;
      await updateDoc(dailySaleRef, {
        itemsSold: newItemsSold,
        totalRevenue: newTotalRevenue,
      });
    } else {
      await setDoc(dailySaleRef, {
        date: todayDateString,
        itemsSold: quantity,
        totalRevenue: saleAmount,
        companyId: companyId,
      });
    }
    console.log(`Daily sale for ${todayDateString} updated in Firestore for company ${companyId}.`);
    
    let isoLastRestocked: string | undefined = undefined;
    if (productData.lastRestocked) {
      if (productData.lastRestocked instanceof Timestamp) {
        isoLastRestocked = productData.lastRestocked.toDate().toISOString();
      } else if (typeof productData.lastRestocked === 'string') {
        isoLastRestocked = productData.lastRestocked;
      }
    }

    const returnableProduct: Product = {
        id: productId,
        name: productData.name,
        description: productData.description,
        price: productData.price,
        stock: newStock,
        category: productData.category,
        imageUrl: productData.imageUrl,
        lastRestocked: isoLastRestocked,
        salesVelocity: productData.salesVelocity,
        companyId: productData.companyId,
        dataAiHint: productData.dataAiHint,
        lowStockThreshold: productData.lowStockThreshold,
      };

    revalidatePath('/products');
    revalidatePath('/');
    return { success: true, product: returnableProduct };
  } catch (e: any) {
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
    
    const productData = docSnap.data() as Omit<Product, 'id'> & { lastRestocked?: Timestamp | string };
    if (productData.companyId !== companyId) { 
      return { success: false, errors: { form: ['Unauthorized: Product does not belong to this company.'] } };
    }

    const newStock = productData.stock + quantity;
    const currentTimestamp = Timestamp.now(); // Get current time for lastRestocked
    await updateDoc(productRef, { 
      stock: newStock,
      lastRestocked: currentTimestamp // Update lastRestocked on restock
    });

    console.log(`Restocked ${quantity} of ${productData.name} for company ${companyId}. New stock in Firestore: ${newStock}`);
    
    const transactionData = {
      productId: productId,
      productName: productData.name,
      type: 'restock',
      quantity: quantity,
      timestamp: currentTimestamp, // Use the same timestamp for transaction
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
        stock: newStock,
        category: productData.category,
        imageUrl: productData.imageUrl,
        lastRestocked: currentTimestamp.toDate().toISOString(), // Convert to ISO string for return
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
    // Correctly order by document ID (which is the date string)
    const q = query(dailySalesRef, orderBy(doc(dailySalesRef, "").id, "asc"));


    const querySnapshot = await getDocs(q);
    
    const companyDailySales: DailySale[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      companyDailySales.push({ 
        date: docSnap.id, 
        totalRevenue: data.totalRevenue,
        itemsSold: data.itemsSold,
        companyId: data.companyId,
      } as DailySale);
    });
    console.log(`Found ${companyDailySales.length} daily sales records for companyId ${companyId} from Firestore.`);
    return companyDailySales;
  } catch (error) {
    console.error(`Error in getDailySales for companyId ${companyId} from Firestore:`, error);
    return [];
  }
}
    

    

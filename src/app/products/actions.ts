'use server';

import type { Product } from '@/types';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';

// In a real app, this would interact with a database.
// For now, we'll simulate it.
let mockProducts: Product[] = [
  { id: 'P001', name: 'Organic Coffee Beans', description: 'Fair-trade, single-origin Arabica beans.', price: 15.00, stock: 75, category: 'Beverages', imageUrl: 'https://placehold.co/400x300.png?text=Coffee+Beans', dataAiHint: 'coffee beans' },
  { id: 'P002', name: 'Artisan Bread Loaf', description: 'Freshly baked sourdough bread.', price: 7.50, stock: 8, category: 'Bakery', imageUrl: 'https://placehold.co/400x300.png?text=Bread+Loaf', dataAiHint: 'bread loaf' },
  { id: 'P003', name: 'Gourmet Cheese Selection', description: 'Assortment of fine imported cheeses.', price: 25.00, stock: 15, category: 'Dairy', imageUrl: 'https://placehold.co/400x300.png?text=Cheese+Selection', dataAiHint: 'cheese' },
  { id: 'P004', name: 'Imported Olive Oil', description: 'Extra virgin olive oil from Italy.', price: 18.75, stock: 0, category: 'Pantry', imageUrl: 'https://placehold.co/400x300.png?text=Olive+Oil', dataAiHint: 'olive oil' },
];

const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Product name is required'),
  description: z.string().optional(),
  price: z.coerce.number().positive('Price must be positive'),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  category: z.string().optional(),
  imageUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
});

export async function getProducts(): Promise<Product[]> {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));
  return mockProducts;
}

export async function addProduct(formData: FormData) {
  const rawFormData = Object.fromEntries(formData.entries());
  const validation = productSchema.safeParse(rawFormData);

  if (!validation.success) {
    return { success: false, errors: validation.error.flatten().fieldErrors };
  }
  
  const newProductData = validation.data;
  const newProduct: Product = {
    ...newProductData,
    id: `P${String(Date.now()).slice(-4)}${String(Math.floor(Math.random()*90)+10)}`, // Simple unique ID
    price: Number(newProductData.price),
    stock: Number(newProductData.stock),
    imageUrl: newProductData.imageUrl || 'https://placehold.co/400x300.png?text=New+Product',
  };

  mockProducts.push(newProduct);
  revalidatePath('/products');
  return { success: true, product: newProduct };
}

export async function updateProduct(formData: FormData) {
  const rawFormData = Object.fromEntries(formData.entries());
  const validation = productSchema.safeParse(rawFormData);

  if (!validation.success || !validation.data.id) {
    return { success: false, errors: validation.error?.flatten().fieldErrors || {id: ['Product ID is missing'] }};
  }

  const updatedProductData = validation.data;
  const productIndex = mockProducts.findIndex(p => p.id === updatedProductData.id);

  if (productIndex === -1) {
    return { success: false, errors: { form: ['Product not found'] } };
  }

  mockProducts[productIndex] = {
    ...mockProducts[productIndex],
    ...updatedProductData,
    price: Number(updatedProductData.price),
    stock: Number(updatedProductData.stock),
    imageUrl: updatedProductData.imageUrl || mockProducts[productIndex].imageUrl,
  };
  
  revalidatePath('/products');
  return { success: true, product: mockProducts[productIndex] };
}

export async function deleteProduct(productId: string) {
  const productIndex = mockProducts.findIndex(p => p.id === productId);
  if (productIndex === -1) {
    return { success: false, errors: { form: ['Product not found'] } };
  }
  mockProducts.splice(productIndex, 1);
  revalidatePath('/products');
  return { success: true };
}

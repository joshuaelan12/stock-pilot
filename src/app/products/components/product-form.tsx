
'use client';

import type { Product } from '@/types';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { addProduct, updateProduct } from '../actions';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Loader2, PlusCircle, Save } from 'lucide-react';

const productFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, {
    message: 'Product name must be at least 2 characters.',
  }),
  description: z.string().optional(),
  price: z.coerce.number().positive({ message: 'Price must be a positive number.' }),
  stock: z.coerce.number().int().min(0, { message: 'Stock must be a non-negative integer.' }),
  category: z.string().optional(),
  imageUrl: z.string().url({ message: 'Please enter a valid image URL.' }).optional().or(z.literal('')),
  lowStockThreshold: z.coerce.number().int().min(0, { message: 'Low stock threshold must be a non-negative integer.' }).optional(),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

interface ProductFormProps {
  product?: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFormSubmit: () => void; 
  companyId: string | null; 
}

const PRODUCT_FORM_ID = "product-form";

export function ProductForm({ product, open, onOpenChange, onFormSubmit, companyId }: ProductFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState(product?.imageUrl || '');


  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: product || {
      name: '',
      description: '',
      price: 0,
      stock: 0,
      category: '',
      imageUrl: '',
      lowStockThreshold: 10, 
    },
  });
  
  useEffect(() => {
    if (open) { 
      if (product) {
        form.reset({
          ...product,
          price: product.price || 0, 
          stock: product.stock || 0,
          lowStockThreshold: product.lowStockThreshold === undefined ? 10 : product.lowStockThreshold,
        });
        setPreviewImageUrl(product.imageUrl || '');
      } else {
        form.reset({
          name: '',
          description: '',
          price: 0,
          stock: 0,
          category: '',
          imageUrl: '',
          lowStockThreshold: 10, 
        });
        setPreviewImageUrl('');
      }
    }
  }, [product, form, open]);

  const currentImageUrl = form.watch('imageUrl');
  useEffect(() => {
    if (currentImageUrl && currentImageUrl.startsWith('http')) {
      setPreviewImageUrl(currentImageUrl);
    } else if (!currentImageUrl && open) { 
       setPreviewImageUrl(product?.imageUrl || 'https://placehold.co/100x100.png?text=No+Image');
    }
  }, [currentImageUrl, product?.imageUrl, open]);


  async function onSubmit(data: ProductFormValues) {
    if (!companyId) {
      toast({
        title: 'Error',
        description: 'Company ID is missing. Cannot save product.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        if (key === 'lowStockThreshold' && value === 0) {
          formData.append(key, '0');
        } else {
          formData.append(key, String(value));
        }
      }
    });
    if (data.id) { 
        formData.append('id', data.id);
    }


    try {
      const result = product?.id 
        ? await updateProduct(formData, companyId) 
        : await addProduct(formData, companyId);

      if (result.success) {
        toast({
          title: product?.id ? 'Product Updated' : 'Product Added',
          description: `${data.name} has been successfully ${product?.id ? 'updated' : 'added'}.`,
        });
        onFormSubmit(); 
        onOpenChange(false); 
      } else {
         const errorMessages = result.errors 
          ? Object.values(result.errors).flat().join(', ') 
          : 'An unknown error occurred.';
        toast({
          title: 'Error',
          description: errorMessages || 'Failed to save product. Please try again.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card sm:max-w-[525px] p-0 flex flex-col max-h-[85vh]">
        <DialogHeader className="p-4 sm:p-6 border-b flex-shrink-0">
          <DialogTitle>{product ? 'Edit Product' : 'Add New Product'}</DialogTitle>
          <DialogDescription>
            {product ? 'Update the details of this product.' : 'Fill in the form to add a new product to your inventory.'}
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex-grow overflow-y-auto p-4 sm:p-6">
          <Form {...form}>
            <form id={PRODUCT_FORM_ID} onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Organic Coffee Beans" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Beverages" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Describe the product..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price ($)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="e.g., 15.99"
                          {...field}
                          value={field.value === 0 ? '' : field.value}
                          onChange={e => field.onChange(e.target.value === '' ? 0 : parseFloat(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="stock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Stock Quantity</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="1"
                          placeholder="e.g., 100"
                          {...field}
                          value={field.value === 0 ? '' : field.value}
                          onChange={e => field.onChange(e.target.value === '' ? 0 : parseInt(e.target.value, 10))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lowStockThreshold"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Low Stock At</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="1"
                          placeholder="e.g., 10"
                          {...field}
                          value={field.value === 0 ? '' : field.value}
                          onChange={e => field.onChange(e.target.value === '' ? 0 : parseInt(e.target.value, 10))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="imageUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Image URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://example.com/image.png" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {previewImageUrl && (
                <div className="mt-2">
                  <Image 
                    src={previewImageUrl} 
                    alt="Product preview" 
                    width={100} 
                    height={100} 
                    className="rounded-md object-cover"
                    data-ai-hint="product image"
                    onError={() => {
                      if (!previewImageUrl.includes('placehold.co')) {
                           setPreviewImageUrl('https://placehold.co/100x100.png?text=Invalid+URL');
                      }
                    }}
                  />
                </div>
              )}
            </form>
          </Form>
        </div>
        
        <DialogFooter className="p-4 sm:p-6 border-t flex-shrink-0">
          <DialogClose asChild>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
          </DialogClose>
          <Button form={PRODUCT_FORM_ID} type="submit" disabled={isSubmitting || !companyId}>
            {isSubmitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : product ? (
              <Save className="mr-2 h-4 w-4" />
            ) : (
              <PlusCircle className="mr-2 h-4 w-4" />
            )}
            {isSubmitting ? (product ? 'Saving...' : 'Adding...') : (product ? 'Save Changes' : 'Save Changes')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

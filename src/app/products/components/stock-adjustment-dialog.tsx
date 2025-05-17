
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
import { useToast } from '@/hooks/use-toast';
import { sellProduct, restockProduct } from '../actions';
import { useState, useEffect } from 'react';
import { Loader2, ArrowDownCircle, ArrowUpCircle, ShoppingCart, PackagePlus } from 'lucide-react';

const stockAdjustmentFormSchema = z.object({
  quantity: z.coerce.number().int().min(1, { message: 'Quantity must be at least 1.' }),
  productId: z.string(), // Hidden, but needed for the action
});

type StockAdjustmentFormValues = z.infer<typeof stockAdjustmentFormSchema>;

interface StockAdjustmentDialogProps {
  product: Product | null;
  adjustmentType: 'sell' | 'restock' | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFormSubmit: () => void;
  companyId: string | null;
}

export function StockAdjustmentDialog({
  product,
  adjustmentType,
  open,
  onOpenChange,
  onFormSubmit,
  companyId,
}: StockAdjustmentDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<StockAdjustmentFormValues>({
    resolver: zodResolver(stockAdjustmentFormSchema),
    defaultValues: {
      quantity: 1,
      productId: product?.id || '',
    },
  });

  useEffect(() => {
    if (open && product) {
      form.reset({
        quantity: 1,
        productId: product.id,
      });
    }
  }, [product, open, form]);

  const maxSellQuantity = product?.stock;
  const currentSchema = stockAdjustmentFormSchema.refine(
    (data) => {
      if (adjustmentType === 'sell' && product && data.quantity > product.stock) {
        return false;
      }
      return true;
    },
    {
      message: `Cannot sell more than available stock (${product?.stock || 0}).`,
      path: ['quantity'], 
    }
  );
  
  form.trigger(); // Re-trigger validation if schema changes due to product stock

  async function onSubmit(data: StockAdjustmentFormValues) {
    if (!companyId || !product || !adjustmentType) {
      toast({
        title: 'Error',
        description: 'Required information is missing.',
        variant: 'destructive',
      });
      return;
    }
    setIsSubmitting(true);

    const formData = new FormData();
    formData.append('productId', product.id);
    formData.append('quantity', String(data.quantity));

    try {
      const result =
        adjustmentType === 'sell'
          ? await sellProduct(formData, companyId)
          : await restockProduct(formData, companyId);

      if (result.success) {
        toast({
          title: `Product ${adjustmentType === 'sell' ? 'Sold' : 'Restocked'}`,
          description: `${product.name} stock has been updated.`,
        });
        onFormSubmit();
        onOpenChange(false);
      } else {
        const errorMessages = result.errors
          ? Object.values(result.errors).flat().join(', ')
          : 'An unknown error occurred.';
        toast({
          title: 'Error',
          description: errorMessages || `Failed to ${adjustmentType} product. Please try again.`,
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

  if (!product || !adjustmentType) return null;

  const dialogTitle = adjustmentType === 'sell' ? 'Sell Product' : 'Restock Product';
  const dialogDescription = `Adjust stock for ${product.name}. Current stock: ${product.stock}.`;
  const buttonIcon = adjustmentType === 'sell' ? <ShoppingCart className="mr-2 h-4 w-4" /> : <PackagePlus className="mr-2 h-4 w-4" />;
  const buttonText = adjustmentType === 'sell' ? 'Sell Quantity' : 'Restock Quantity';


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-card">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            {adjustmentType === 'sell' ? <ArrowDownCircle className="mr-2 h-5 w-5 text-red-500" /> : <ArrowUpCircle className="mr-2 h-5 w-5 text-green-500" />}
            {dialogTitle}
          </DialogTitle>
          <DialogDescription>{dialogDescription}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Quantity</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      min="1"
                      max={adjustmentType === 'sell' ? maxSellQuantity : undefined}
                      placeholder="Enter quantity" 
                      {...field}
                      onChange={e => field.onChange(parseInt(e.target.value, 10) || 0)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting || !companyId}>
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  buttonIcon
                )}
                {isSubmitting ? (adjustmentType === 'sell' ? 'Selling...' : 'Restocking...') : buttonText}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

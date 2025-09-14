'use client';

import type { Product } from '@/types';
import { useEffect, useState, useMemo } from 'react';
import Image from 'next/image';
import { PackageSearch, ArrowDownCircle, ArrowUpCircle, Search, PlusCircle } from 'lucide-react';
import PageTitle from '@/components/page-title';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StockAdjustmentDialog } from '../components/stock-adjustment-dialog';
import { getProducts } from './../actions'; 
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { useRouter } from 'next/navigation';

export default function ProductActionsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);
  const [isStockAdjustmentDialogOpen, setIsStockAdjustmentDialogOpen] = useState(false);
  const [productToAdjust, setProductToAdjust] = useState<Product | null>(null);
  const [adjustmentType, setAdjustmentType] = useState<'sell' | 'restock' | null>(null);

  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const companyIdFromLocalStorage = localStorage.getItem('currentCompanyId');
    if (companyIdFromLocalStorage && companyIdFromLocalStorage.startsWith('comp_')) {
      setCurrentCompanyId(companyIdFromLocalStorage);
    } else {
      console.warn(`No valid companyId found in localStorage. Actions page will show 'No Company Selected' state.`);
      setIsLoading(false);
    }
  }, []);

  const fetchProducts = async () => {
    if (!currentCompanyId) {
      setIsLoading(false);
      setProducts([]);
      return;
    }
    setIsLoading(true);
    try {
      const fetchedProducts = await getProducts(currentCompanyId);
      setProducts(fetchedProducts);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to fetch products.', variant: 'destructive' });
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [currentCompanyId]);

  const handleOpenStockAdjustmentDialog = (product: Product, type: 'sell' | 'restock') => {
    setProductToAdjust(product);
    setAdjustmentType(type);
    setIsStockAdjustmentDialogOpen(true);
  };
  
  const handleFormSubmit = () => {
    fetchProducts();
  };

  const filteredProducts = useMemo(() => {
    if (!searchQuery) {
      return products;
    }
    return products.filter(product =>
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (product.category && product.category.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [products, searchQuery]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <PageTitle>Product Actions</PageTitle>
        </div>
        <Skeleton className="h-10 w-full mb-4" />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-16 w-16 rounded-md mb-4" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full" />
              </CardContent>
              <CardFooter className="grid grid-cols-2 gap-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <PageTitle>Product Actions</PageTitle>
        <Button onClick={() => router.push('/products')} className="w-full sm:w-auto">
          <PlusCircle className="mr-2 h-4 w-4" /> Add/Edit Products
        </Button>
      </div>
       <p className="text-muted-foreground">
        Quickly sell or restock items from your inventory. For adding new products or editing details, go to the Manage Products page.
      </p>

      <div className="relative w-full">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search products by name or category..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 w-full"
          disabled={!currentCompanyId}
        />
      </div>

      {!currentCompanyId ? (
        <Card>
          <CardHeader>
            <CardTitle>No Company Selected</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center text-center py-12">
            <PackageSearch className="h-16 w-16 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Please log in to manage your company's products.</p>
          </CardContent>
        </Card>
      ) : filteredProducts.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{searchQuery ? 'No Matching Products' : 'No Products Found'}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center text-center py-12">
            <PackageSearch className="h-16 w-16 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              {searchQuery ? 'Try a different search term.' : 'You haven\'t added any products yet.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <Card key={product.id} className="flex flex-col">
              <CardHeader className="flex-shrink-0">
                <Image
                  src={product.imageUrl || 'https://placehold.co/400x300.png?text=N/A'}
                  alt={product.name}
                  width={400}
                  height={300}
                  className="rounded-md object-cover aspect-[4/3] mb-4"
                  data-ai-hint={product.dataAiHint || product.category || "product"}
                />
                <CardTitle className="text-lg">{product.name}</CardTitle>
                <CardDescription>{product.category || 'Uncategorized'}</CardDescription>
              </CardHeader>
              <CardContent className="flex-grow">
                 <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Current Stock:</span>
                     <Badge
                      variant={
                        product.stock === 0 ? 'destructive'
                        : product.stock <= (product.lowStockThreshold ?? 10) ? 'secondary'
                        : 'outline'
                      }
                    >
                      {product.stock}
                    </Badge>
                 </div>
              </CardContent>
              <CardFooter className="grid grid-cols-2 gap-2 flex-shrink-0 mt-auto">
                <Button variant="outline" onClick={() => handleOpenStockAdjustmentDialog(product, 'sell')} disabled={product.stock === 0}>
                  <ArrowDownCircle className="mr-2 h-4 w-4" />
                  Sell
                </Button>
                <Button variant="outline" onClick={() => handleOpenStockAdjustmentDialog(product, 'restock')}>
                  <ArrowUpCircle className="mr-2 h-4 w-4" />
                  Restock
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <StockAdjustmentDialog
        product={productToAdjust}
        adjustmentType={adjustmentType}
        open={isStockAdjustmentDialogOpen}
        onOpenChange={setIsStockAdjustmentDialogOpen}
        onFormSubmit={handleFormSubmit}
        companyId={currentCompanyId}
      />
    </div>
  );
}

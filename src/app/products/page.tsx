
'use client';

import type { Product } from '@/types';
import { useEffect, useState, useMemo } from 'react';
import Image from 'next/image';
import { PlusCircle, Edit3, Trash2, MoreHorizontal, PackageSearch, ArrowDownCircle, ArrowUpCircle, Search } from 'lucide-react';
import PageTitle from '@/components/page-title';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { ProductForm } from './components/product-form';
import { StockAdjustmentDialog } from './components/stock-adjustment-dialog';
import { getProducts, deleteProduct } from './actions'; 
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

// const MOCK_CURRENT_COMPANY_ID = 'comp_alpha_corp_123'; // No longer used as a fallback here

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);

  const [isStockAdjustmentDialogOpen, setIsStockAdjustmentDialogOpen] = useState(false);
  const [productToAdjust, setProductToAdjust] = useState<Product | null>(null);
  const [adjustmentType, setAdjustmentType] = useState<'sell' | 'restock' | null>(null);

  const { toast } = useToast();

  useEffect(() => {
    const companyIdFromLocalStorage = localStorage.getItem('currentCompanyId'); 
    if (companyIdFromLocalStorage && companyIdFromLocalStorage.startsWith('comp_')) {
      setCurrentCompanyId(companyIdFromLocalStorage);
    } else {
       console.warn(`No valid companyId found in localStorage. Products page will show 'No Company Selected' state or prompt for login.`);
       // currentCompanyId remains null (its initial state), allowing the UI to handle it.
       // This ensures the page doesn't incorrectly default to a mock company.
    }
  }, []);


  const fetchProducts = async () => {
    if (!currentCompanyId) {
      // This condition will be met if localStorage didn't provide a valid ID,
      // or if currentCompanyId is explicitly set to null.
      // The UI further down handles displaying a "No Company Selected" message.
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
    // This effect runs when currentCompanyId changes (e.g., after being set from localStorage)
    // or on initial mount if currentCompanyId was already set (less likely with current setup).
    fetchProducts(); 
  }, [currentCompanyId]); // fetchProducts is stable, so only currentCompanyId is needed here.

  const handleAddProduct = () => {
    setSelectedProduct(null);
    setIsFormOpen(true);
  };

  const handleEditProduct = (product: Product) => {
    setSelectedProduct(product);
    setIsFormOpen(true);
  };

  const handleDeleteRequest = (product: Product) => {
    setProductToDelete(product);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!productToDelete || !currentCompanyId) return;
    try {
      const result = await deleteProduct(productToDelete.id, currentCompanyId);
      if (result.success) {
        toast({ title: 'Product Deleted', description: `${productToDelete.name} has been deleted.` });
        fetchProducts(); 
      } else {
        toast({ title: 'Error', description: result.errors?.form || 'Failed to delete product.', variant: 'destructive' });
      }
    } catch (error) {
       toast({ title: 'Error', description: 'An unexpected error occurred.', variant: 'destructive' });
    } finally {
      setIsDeleteDialogOpen(false);
      setProductToDelete(null);
    }
  };
  
  const handleOpenStockAdjustmentDialog = (product: Product, type: 'sell' | 'restock') => {
    setProductToAdjust(product);
    setAdjustmentType(type);
    setIsStockAdjustmentDialogOpen(true);
  };

  const handleProductOrStockFormSubmit = async () => {
    // fetchProducts will use the currentCompanyId state
    await fetchProducts(); 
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


  if (!currentCompanyId && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-200px)]">
          <PackageSearch className="h-16 w-16 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-semibold mb-2">No Company Selected</h2>
          <p className="text-muted-foreground text-center">
            Please log in to manage your company's products. <br/>
            (Ensure `currentCompanyId` is set in localStorage after login for correct company data.)
          </p>
      </div>
    )
  }


  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <PageTitle>Manage Products</PageTitle>
          <Button disabled>
            <PlusCircle className="mr-2 h-4 w-4" /> Add New Product
          </Button>
        </div>
        <div className="relative w-full mb-4">
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px] hidden sm:table-cell">Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead className="w-[50px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell className="hidden sm:table-cell"><Skeleton className="h-12 w-12 rounded-md" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-[100px]" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-4 w-[60px] ml-auto" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-4 w-[40px] ml-auto" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-8 w-8 rounded-md ml-auto" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <PageTitle>Manage Products</PageTitle>
        <Button onClick={handleAddProduct} disabled={!currentCompanyId} className="w-full sm:w-auto">
          <PlusCircle className="mr-2 h-4 w-4" /> Add New Product
        </Button>
      </div>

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

      {filteredProducts.length === 0 && currentCompanyId ? (
          <Card>
            <CardHeader>
              <CardTitle>{searchQuery ? 'No Matching Products' : 'No Products Yet'}</CardTitle>
              <CardDescription>
                {searchQuery 
                  ? `Your search for "${searchQuery}" did not match any products.`
                  : `Your company (ID: ${currentCompanyId}) doesn't have any products listed. Get started by adding one!`}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center text-center">
                <PackageSearch className="h-24 w-24 text-muted-foreground mb-6" />
                <p className="text-lg text-muted-foreground mb-4">
                    {searchQuery ? 'Try adjusting your search terms.' : 'Click the "Add New Product" button to add your first item.'}
                </p>
            </CardContent>
        </Card>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px] hidden sm:table-cell">Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead className="w-[50px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="hidden sm:table-cell">
                      <Image
                        src={product.imageUrl || 'https://placehold.co/64x64.png?text=N/A'}
                        alt={product.name}
                        width={48}
                        height={48}
                        className="rounded-md object-cover"
                        data-ai-hint={product.dataAiHint || product.category || "product"}
                      />
                    </TableCell>
                    <TableCell className="font-medium">
                      {product.name}
                      <div className="text-xs text-muted-foreground md:hidden">{product.category}</div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{product.category || '-'}</TableCell>
                    <TableCell className="text-right">${product.price.toFixed(2)}</TableCell>
                    <TableCell className="text-right">
                      <Badge 
                        variant={
                          product.stock === 0 ? 'destructive' 
                          : product.stock <= (product.lowStockThreshold ?? 10) ? 'secondary' 
                          : 'outline'
                        }
                      >
                        {product.stock}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleOpenStockAdjustmentDialog(product, 'sell')}>
                            <ArrowDownCircle className="mr-2 h-4 w-4 text-red-500" />
                            <span>Sell</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleOpenStockAdjustmentDialog(product, 'restock')}>
                            <ArrowUpCircle className="mr-2 h-4 w-4 text-green-500" />
                            <span>Restock</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleEditProduct(product)}>
                            <Edit3 className="mr-2 h-4 w-4" />
                            <span>Edit</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDeleteRequest(product)} className="text-destructive focus:text-destructive focus:bg-destructive/10">
                            <Trash2 className="mr-2 h-4 w-4" />
                            <span>Delete</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>
      )}

      <ProductForm
        product={selectedProduct}
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        onFormSubmit={handleProductOrStockFormSubmit} 
        companyId={currentCompanyId} 
      />

      <StockAdjustmentDialog
        product={productToAdjust}
        adjustmentType={adjustmentType}
        open={isStockAdjustmentDialogOpen}
        onOpenChange={setIsStockAdjustmentDialogOpen}
        onFormSubmit={handleProductOrStockFormSubmit}
        companyId={currentCompanyId}
      />

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the product
              "{productToDelete?.name}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

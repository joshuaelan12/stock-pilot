
'use client';

import type { Product } from '@/types';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { PlusCircle, Edit3, Trash2, MoreHorizontal, PackageSearch } from 'lucide-react';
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
import { getProducts, deleteProduct, addProduct, updateProduct } from './actions'; // Ensure addProduct, updateProduct are imported
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';


// SIMULATION: In a real app, this would come from user session/context after login.
// For demonstration, let's use a mock companyId. If you sign up a new company,
// you'd need to update this to that company's ID to see its products.
// You can find generated company IDs in the server console when you sign up.
// Example: 'comp_alpha_corp_123' or 'comp_new_company_1629394858'
const MOCK_CURRENT_COMPANY_ID = 'comp_alpha_corp_123'; // Or use one generated during your signup test

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  
  // THIS IS FOR SIMULATION - In a real app, get this from auth context
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);


  const { toast } = useToast();

  useEffect(() => {
    // Simulate fetching companyId from auth state or local storage after login
    // For now, we set it to our mock ID.
    // In a real app, you might do something like:
    // const user = AuthService.getCurrentUser(); 
    // if (user && user.companyId) setCurrentCompanyId(user.companyId); else router.push('/login');
    const companyIdFromSomewhere = localStorage.getItem('currentCompanyId'); // Example of getting it
    if (companyIdFromSomewhere) {
      setCurrentCompanyId(companyIdFromSomewhere);
    } else {
      // Fallback or redirect if no companyId is found (e.g., user not logged in properly)
      // For this demo, using the hardcoded MOCK_CURRENT_COMPANY_ID if nothing in localStorage
      // This part needs to be robust in a real app.
       console.warn(`No companyId found in localStorage, using MOCK_CURRENT_COMPANY_ID: ${MOCK_CURRENT_COMPANY_ID}. Sign up and log in, then set 'currentCompanyId' in localStorage manually for testing specific companies.`);
       setCurrentCompanyId(MOCK_CURRENT_COMPANY_ID);
    }
  }, []);


  const fetchProducts = async () => {
    if (!currentCompanyId) {
      // This check is important. If currentCompanyId is null, perhaps the user isn't "logged in"
      // or their session data isn't loaded yet.
      // For this example, if it's null initially, we might not fetch or show a message.
      // However, our useEffect above tries to set it.
      toast({ title: 'Company ID Missing', description: 'Cannot fetch products without a company ID.', variant: 'destructive' });
      setIsLoading(false); // Stop loading if we can't proceed
      setProducts([]); // Clear products
      return;
    }
    setIsLoading(true);
    try {
      const fetchedProducts = await getProducts(currentCompanyId);
      setProducts(fetchedProducts);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to fetch products.', variant: 'destructive' });
      setProducts([]); // Clear products on error
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (currentCompanyId) { // Only fetch if companyId is available
      fetchProducts();
    }
  }, [currentCompanyId]); // Re-fetch if currentCompanyId changes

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

  const handleFormSubmit = async () => {
    // This function is called by ProductForm on successful submission
    // It now needs to know the companyId to pass to addProduct/updateProduct
    // However, the actions are called directly from ProductForm now.
    // This callback is just for re-fetching.
    if (currentCompanyId) {
      await fetchProducts(); // Re-fetch products for the current company
    }
  };

  if (!currentCompanyId && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-200px)]">
          <PackageSearch className="h-16 w-16 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-semibold mb-2">No Company Selected</h2>
          <p className="text-muted-foreground text-center">
            Please log in to manage your company's products. <br/>
            (For testing, ensure `currentCompanyId` is set in localStorage after login, or update MOCK_CURRENT_COMPANY_ID in `src/app/products/page.tsx`)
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
      <div className="flex justify-between items-center">
        <PageTitle>Manage Products</PageTitle>
        <Button onClick={handleAddProduct} disabled={!currentCompanyId}>
          <PlusCircle className="mr-2 h-4 w-4" /> Add New Product
        </Button>
      </div>

      {products.length === 0 && currentCompanyId ? (
          <Card>
            <CardHeader>
              <CardTitle>No Products Yet</CardTitle>
              <CardDescription>
                Your company (ID: {currentCompanyId}) doesn't have any products listed. Get started by adding one!
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center text-center">
                <PackageSearch className="h-24 w-24 text-muted-foreground mb-6" />
                <p className="text-lg text-muted-foreground mb-4">
                    Click the "Add New Product" button to add your first item.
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
              {products.map((product) => (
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
                      <Badge variant={product.stock === 0 ? 'destructive' : product.stock < 10 ? 'secondary' : 'outline'}>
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
        onFormSubmit={handleFormSubmit} // This will trigger a re-fetch
        // Pass companyId to the form so it can use it when calling actions
        // This assumes ProductForm is updated to accept and use companyId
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

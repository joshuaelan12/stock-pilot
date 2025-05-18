
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Wand2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { RestockRecommendationInput, RestockRecommendationOutput } from '@/ai/flows/restock-recommendation';
import { getRestockRecommendation } from '@/ai/flows/restock-recommendation';
import { getProducts, getTransactions } from '@/app/products/actions';
import type { Product, Transaction } from '@/types';

const restockFormSchema = z.object({
  recentSalesData: z.string().min(1, 'Please provide some sales data or "N/A" if none.'),
  currentStockLevels: z.string().min(1, 'Please provide current stock levels or "N/A" if none.'),
  storageCapacity: z.string().min(1, 'Please specify storage capacity.'),
});

type RestockFormValues = z.infer<typeof restockFormSchema>;

export function RestockForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [recommendation, setRecommendation] = useState<RestockRecommendationOutput | null>(null);
  const { toast } = useToast();
  
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);
  const [isLoadingCompanyData, setIsLoadingCompanyData] = useState(true);

  const form = useForm<RestockFormValues>({
    resolver: zodResolver(restockFormSchema),
    defaultValues: {
      recentSalesData: 'Loading sales data...',
      currentStockLevels: 'Loading stock levels...',
      storageCapacity: 'Space for 100 small items or 50 large items.',
    },
  });

  useEffect(() => {
    const companyIdFromStorage = localStorage.getItem('currentCompanyId');
    if (companyIdFromStorage && companyIdFromStorage.startsWith('comp_')) {
      setCurrentCompanyId(companyIdFromStorage);
    } else {
      toast({
        title: 'Company ID Missing',
        description: 'Could not find company information. Please log in again.',
        variant: 'destructive',
      });
      setIsLoadingCompanyData(false);
    }
  }, [toast]);

  useEffect(() => {
    if (currentCompanyId) {
      setIsLoadingCompanyData(true);
      const fetchData = async () => {
        try {
          const [products, transactions] = await Promise.all([
            getProducts(currentCompanyId),
            getTransactions(currentCompanyId),
          ]);

          const stockLevelsString = products.length > 0
            ? products.map(p => `${p.name}: ${p.stock} units`).join('\n')
            : 'No products found for this company.';

          const salesTransactions = transactions.filter(t => t.type === 'sale').slice(0, 30); // Get last 30 sales for brevity
          let salesDataString = 'No recent sales transactions for this company.';
          if (salesTransactions.length > 0) {
            const salesSummary: { [productName: string]: number } = {};
            salesTransactions.forEach(tx => {
              salesSummary[tx.productName] = (salesSummary[tx.productName] || 0) + tx.quantity;
            });
            salesDataString = Object.entries(salesSummary)
              .map(([name, qty]) => `${name}: ${qty} units sold in recent transactions.`)
              .join('\n');
          }
          
          form.reset({
            recentSalesData: salesDataString,
            currentStockLevels: stockLevelsString,
            storageCapacity: form.getValues('storageCapacity') || 'Space for 100 small items or 50 large items.',
          });

        } catch (error) {
          console.error('Error fetching company data for restock wizard:', error);
          toast({
            title: 'Error Fetching Data',
            description: 'Could not load company product and sales data.',
            variant: 'destructive',
          });
           form.reset({
            recentSalesData: 'Error loading sales data.',
            currentStockLevels: 'Error loading stock data.',
            storageCapacity: form.getValues('storageCapacity'),
          });
        } finally {
          setIsLoadingCompanyData(false);
        }
      };
      fetchData();
    } else {
      // Handle case where currentCompanyId is null after initial check
      form.reset({
        recentSalesData: 'No company selected. Please log in.',
        currentStockLevels: 'No company selected. Please log in.',
        storageCapacity: form.getValues('storageCapacity'),
      });
      setIsLoadingCompanyData(false);
    }
  }, [currentCompanyId, form, toast]);


  async function onSubmit(data: RestockFormValues) {
    setIsLoading(true);
    setRecommendation(null);
    if (!currentCompanyId) {
        toast({
            title: 'Cannot Generate Recommendations',
            description: 'No company information available. Please log in.',
            variant: 'destructive',
        });
        setIsLoading(false);
        return;
    }
    try {
      const result = await getRestockRecommendation(data as RestockRecommendationInput);
      setRecommendation(result);
      toast({
        title: 'Recommendations Generated',
        description: 'AI has provided restock suggestions.',
      });
    } catch (error) {
      console.error('Error getting restock recommendation:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate recommendations. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }

  if (!currentCompanyId && !isLoadingCompanyData) {
    return (
      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="flex items-center">
            <AlertTriangle className="mr-2 h-5 w-5 text-destructive" />
            Action Required
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            No company information found. Please log in to use the Restock Wizard.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Restock Input</CardTitle>
          <CardDescription>
            Provide the necessary data for the AI to generate restock recommendations.
            {isLoadingCompanyData && " Fetching your company's data..."}
            {!isLoadingCompanyData && currentCompanyId && " Data below is pre-filled from your company records. You can edit it if needed."}
          </CardDescription>
        </CardHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="recentSalesData"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Recent Sales Data (Auto-filled)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., Product A: 50 units sold (last 7 days)..."
                        className="min-h-[100px]"
                        {...field}
                        disabled={isLoadingCompanyData}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="currentStockLevels"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Stock Levels (Auto-filled)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., Product A: 15 units..."
                        className="min-h-[100px]"
                        {...field}
                        disabled={isLoadingCompanyData}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="storageCapacity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Storage Capacity (Manual Input)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., 100 small items, 2 shelves available" 
                        {...field} 
                        disabled={isLoadingCompanyData}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter>
              <Button type="submit" disabled={isLoading || isLoadingCompanyData || !currentCompanyId} className="w-full sm:w-auto">
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isLoadingCompanyData && !isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {!isLoading && !isLoadingCompanyData && <Wand2 className="mr-2 h-4 w-4" />}
                {isLoading ? 'Generating...' : (isLoadingCompanyData ? 'Loading Data...' : 'Generate Recommendations')}
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>

      {isLoading && !isLoadingCompanyData && ( // Show AI loading only if company data is loaded
        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center min-h-[200px]">
            <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">AI is generating recommendations, please wait...</p>
          </CardContent>
        </Card>
      )}

      {recommendation && !isLoading && (
        <Card>
          <CardHeader>
            <CardTitle>AI Restock Recommendations</CardTitle>
            <CardDescription>{recommendation.summary}</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Recommended Quantity</TableHead>
                  <TableHead>Reasoning</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recommendation.productRecommendations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center h-24">
                      No specific product recommendations generated. Check the summary.
                    </TableCell>
                  </TableRow>
                ) : (
                  recommendation.productRecommendations.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{item.productName}</TableCell>
                      <TableCell className="text-right">{item.restockQuantity}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{item.reasoning}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}


    
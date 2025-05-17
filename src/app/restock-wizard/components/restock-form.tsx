'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Wand2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { RestockRecommendationInput, RestockRecommendationOutput } from '@/ai/flows/restock-recommendation';
import { getRestockRecommendation } from '@/ai/flows/restock-recommendation';


const restockFormSchema = z.object({
  recentSalesData: z.string().min(10, 'Please provide some sales data.'),
  currentStockLevels: z.string().min(10, 'Please provide current stock levels.'),
  storageCapacity: z.string().min(1, 'Please specify storage capacity.'),
});

type RestockFormValues = z.infer<typeof restockFormSchema>;

export function RestockForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [recommendation, setRecommendation] = useState<RestockRecommendationOutput | null>(null);
  const { toast } = useToast();

  const form = useForm<RestockFormValues>({
    resolver: zodResolver(restockFormSchema),
    defaultValues: {
      recentSalesData: 'Product A: 50 units sold in last 7 days.\nProduct B: 20 units sold in last 7 days, 5 sold yesterday.\nProduct C: 5 units sold in last 7 days.',
      currentStockLevels: 'Product A: 15 units\nProduct B: 5 units\nProduct C: 25 units',
      storageCapacity: 'Space for 100 small items or 50 large items.',
    },
  });

  async function onSubmit(data: RestockFormValues) {
    setIsLoading(true);
    setRecommendation(null);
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

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Restock Input</CardTitle>
          <CardDescription>Provide the necessary data for the AI to generate restock recommendations.</CardDescription>
        </CardHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="recentSalesData"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Recent Sales Data</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., Product A: 50 units sold (last 7 days)..."
                        className="min-h-[100px]"
                        {...field}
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
                    <FormLabel>Current Stock Levels</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., Product A: 15 units..."
                        className="min-h-[100px]"
                        {...field}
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
                    <FormLabel>Storage Capacity</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., 100 small items, 2 shelves available" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter>
              <Button type="submit" disabled={isLoading} className="w-full sm:w-auto">
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="mr-2 h-4 w-4" />
                )}
                Generate Recommendations
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>

      {isLoading && (
        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center min-h-[200px]">
            <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Generating recommendations, please wait...</p>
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

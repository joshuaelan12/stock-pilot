'use server';
/**
 * @fileOverview AI-powered restock recommendation tool.
 *
 * - getRestockRecommendation - A function that suggests optimal restock quantities based on sales trends and stock levels.
 * - RestockRecommendationInput - The input type for the getRestockRecommendation function.
 * - RestockRecommendationOutput - The return type for the getRestockRecommendation function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const RestockRecommendationInputSchema = z.object({
  recentSalesData: z.string().describe('Recent sales data, including product names, quantities sold, and dates.'),
  currentStockLevels: z.string().describe('Current stock levels for each product.'),
  storageCapacity: z.string().describe('Available storage capacity for new stock.'),
});
export type RestockRecommendationInput = z.infer<typeof RestockRecommendationInputSchema>;

const RestockRecommendationOutputSchema = z.object({
  productRecommendations: z.array(
    z.object({
      productName: z.string().describe('The name of the product.'),
      restockQuantity: z.number().describe('The recommended restock quantity.'),
      reasoning: z.string().describe('The reasoning behind the restock recommendation.'),
    })
  ).describe('Recommended restock quantities for each product, with reasoning.'),
  summary: z.string().describe('A summary of the restock recommendations.'),
});
export type RestockRecommendationOutput = z.infer<typeof RestockRecommendationOutputSchema>;

export async function getRestockRecommendation(input: RestockRecommendationInput): Promise<RestockRecommendationOutput> {
  return restockRecommendationFlow(input);
}

const restockRecommendationPrompt = ai.definePrompt({
  name: 'restockRecommendationPrompt',
  input: {schema: RestockRecommendationInputSchema},
  output: {schema: RestockRecommendationOutputSchema},
  prompt: `You are an AI assistant helping salespersons determine optimal restock quantities.

  Analyze the recent sales data and current stock levels to suggest restock quantities for each product.
  Consider the available storage capacity when making your recommendations.
  Provide clear reasoning for each recommendation.

  Recent Sales Data: {{{recentSalesData}}}
  Current Stock Levels: {{{currentStockLevels}}}
  Storage Capacity: {{{storageCapacity}}}

  Format your response as a JSON object with productRecommendations (array of productName, restockQuantity, and reasoning) and summary fields.
  Make sure that restockQuantity is an integer.
  `,
});

const restockRecommendationFlow = ai.defineFlow(
  {
    name: 'restockRecommendationFlow',
    inputSchema: RestockRecommendationInputSchema,
    outputSchema: RestockRecommendationOutputSchema,
  },
  async input => {
    const {output} = await restockRecommendationPrompt(input);
    return output!;
  }
);

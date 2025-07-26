
'use server';
/**
 * @fileOverview An AI flow to extract transaction data from a raw JSON representation of an Excel file.
 *
 * - extractTransactionsFromExcel - A function that handles the data extraction process.
 * - ExtractTransactionsInput - The input type for the function.
 * - ExtractTransactionsOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { categories } from '@/lib/categories';

const ExtractTransactionsInputSchema = z.object({
  excelData: z.string().describe('A JSON string representing the rows of an Excel sheet.'),
});
export type ExtractTransactionsInput = z.infer<typeof ExtractTransactionsInputSchema>;

const TransactionSchema = z.object({
  title: z.string().describe('The description of the transaction.'),
  date: z.string().describe('The date of the transaction in ISO 8601 format (YYYY-MM-DD). If the date is ambiguous or cannot be determined, use the current date.'),
  amount: z.number().describe('The transaction amount as a positive number.'),
  type: z.enum(['credit', 'debit']).describe("The type of transaction. 'credit' for income, 'debit' for expenses."),
  categoryId: z.string().describe('The ID of the most relevant category for this transaction.'),
  currency: z.string().optional().describe('The currency of the transaction (e.g., USD, IDR).'),
});

// This is the plain TypeScript type that will be returned to the client.
export type ExtractTransactionsOutput = {
  transactions: Array<{
    title: string;
    date: string;
    amount: number;
    type: 'credit' | 'debit';
    categoryId: string;
    currency?: string;
  }>;
};

// This is the Zod schema used internally to validate the AI's output.
const ExtractTransactionsOutputSchema = z.object({
  transactions: z.array(TransactionSchema),
});


export async function extractTransactionsFromExcel(input: ExtractTransactionsInput): Promise<ExtractTransactionsOutput> {
  return extractTransactionsFromExcelFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractTransactionsFromExcelPrompt',
  input: { schema: ExtractTransactionsInputSchema },
  output: { schema: ExtractTransactionsOutputSchema },
  prompt: `You are an intelligent data extraction assistant. Your task is to analyze the provided JSON data, which comes from an Excel file, and extract a list of financial transactions.

You must identify the columns that likely correspond to the transaction's description/title, date, and amounts.
- Some files might have separate 'debit' and 'credit' columns, while others might have a single 'amount' column and a 'type' column.
- Your goal is to create a structured list of transactions.
- For each transaction, determine if it is a 'debit' (an expense) or a 'credit' (income).
- Analyze the transaction title to determine the most appropriate category from the provided list and assign its ID.
- Ensure the date is in a valid format (YYYY-MM-DD). If the year is missing, assume the current year. If the full date is invalid or missing, use today's date.
- The amount should always be a positive number.
- Identify the currency if mentioned (e.g., Rp, $, USD, IDR), otherwise default to IDR.

Here are the available categories:
${categories.map(c => `- ${c.name} (id: ${c.id})`).join('\n')}

JSON Data from Excel:
{{{excelData}}}

Extract the transactions based on these instructions.`,
});

const extractTransactionsFromExcelFlow = ai.defineFlow(
  {
    name: 'extractTransactionsFromExcelFlow',
    inputSchema: ExtractTransactionsInputSchema,
    outputSchema: ExtractTransactionsOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error('AI failed to extract transactions.');
    }
    return output;
  }
);

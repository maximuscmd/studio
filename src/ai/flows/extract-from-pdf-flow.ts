
'use server';
/**
 * @fileOverview An AI flow to extract transaction data from the text content of a PDF file.
 *
 * - extractFromPdf - A function that handles the data extraction process from PDF text.
 * - ExtractFromPdfInput - The input type for the function.
 * - ExtractFromPdfOutput - The return type for the function (shared with Excel extraction).
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { categories } from '@/lib/categories';
import type { ExtractTransactionsOutput } from './extract-transactions-from-excel-flow';
// Do not import pdf-parse at the top level

const ExtractFromPdfInputSchema = z.object({
  pdfDataUri: z.string().describe("A PDF file encoded as a data URI. Expected format: 'data:application/pdf;base64,<encoded_data>'."),
});
export type ExtractFromPdfInput = z.infer<typeof ExtractFromPdfInputSchema>;

const TransactionSchema = z.object({
  title: z.string().describe('The description of the transaction.'),
  date: z.string().describe('The date of the transaction in ISO 8601 format (YYYY-MM-DD). If the date is ambiguous or cannot be determined, use the current date.'),
  amount: z.number().describe('The transaction amount as a positive number.'),
  type: z.enum(['credit', 'debit']).describe("'credit' for income, 'debit' for expenses."),
  categoryId: z.string().describe('The ID of the most relevant category for this transaction.'),
});

const ExtractFromPdfOutputSchema = z.object({
  transactions: z.array(TransactionSchema),
});

export async function extractFromPdf(input: ExtractFromPdfInput): Promise<ExtractTransactionsOutput> {
  return extractFromPdfFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractFromPdfPrompt',
  input: { schema: z.object({ pdfTextContent: z.string() }) },
  output: { schema: ExtractFromPdfOutputSchema },
  prompt: `You are an intelligent data extraction assistant. Your task is to analyze the provided text, which has been extracted from a PDF document, and extract a list of financial transactions.

The text may be unstructured. You must identify patterns that indicate transaction details like description, date, and amounts.
- Some documents might have columns for 'debit' and 'credit', while others might list expenses and income separately.
- Your goal is to create a structured list of transactions.
- For each transaction, determine if it is a 'debit' (an expense) or a 'credit' (income).
- Analyze the transaction description to determine the most appropriate category from the provided list and assign its ID.
- Ensure the date is in a valid format (YYYY-MM-DD). If the year is missing, assume the current year. If the full date is invalid or missing, use today's date.
- The amount should always be a positive number.

Here are the available categories:
${categories.map(c => `- ${c.name} (id: ${c.id})`).join('\n')}

Text content from PDF:
{{{pdfTextContent}}}

Extract the transactions based on these instructions.`,
});

const extractFromPdfFlow = ai.defineFlow(
  {
    name: 'extractFromPdfFlow',
    inputSchema: ExtractFromPdfInputSchema,
    outputSchema: ExtractFromPdfOutputSchema,
  },
  async (input) => {
    // Dynamically import pdf-parse only on the server, inside the flow.
    const pdf = (await import('pdf-parse/lib/pdf-parse')).default;

    // Convert data URI to buffer
    const base64Data = input.pdfDataUri.split(',')[1];
    if (!base64Data) {
      throw new Error('Invalid PDF data URI format.');
    }
    const pdfBuffer = Buffer.from(base64Data, 'base64');
    
    // Parse PDF on the server
    const pdfData = await pdf(pdfBuffer);

    // Call the prompt with the extracted text, wrapped in the correct object structure.
    const { output } = await prompt({ pdfTextContent: pdfData.text });
    
    if (!output) {
      throw new Error('AI failed to extract transactions from PDF.');
    }
    return output;
  }
);

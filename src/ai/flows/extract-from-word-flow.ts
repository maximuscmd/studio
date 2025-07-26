
'use server';
/**
 * @fileOverview An AI flow to extract transaction data from a Word (.docx) Data URI.
 *
 * - extractFromWord - A function that handles the data extraction process from a Word document.
 * - ExtractFromWordInput - The input type for the function.
 * - ExtractTransactionsOutput - The return type is shared with other extraction flows.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import mammoth from 'mammoth';
import { categories } from '@/lib/categories';
import type { ExtractTransactionsOutput } from './extract-transactions-from-excel-flow';


const ExtractFromWordInputSchema = z.object({
  wordDataUri: z.string().describe("A .docx file as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."),
});
export type ExtractFromWordInput = z.infer<typeof ExtractFromWordInputSchema>;

const TransactionSchema = z.object({
  title: z.string().describe('The description of the transaction.'),
  date: z.string().describe('The date of the transaction in ISO 8601 format (YYYY-MM-DD). If the date is ambiguous or cannot be determined, use the current date.'),
  amount: z.number().describe('The transaction amount as a positive number.'),
  type: z.enum(['credit', 'debit']).describe("'credit' for income, 'debit' for expenses."),
  categoryId: z.string().describe('The ID of the most relevant category for this transaction.'),
  currency: z.string().optional().describe('The currency of the transaction (e.g., USD, IDR).'),
});

const ExtractFromWordOutputSchema = z.object({
  transactions: z.array(TransactionSchema),
});


export async function extractFromWord(input: ExtractFromWordInput): Promise<ExtractTransactionsOutput> {
  return extractFromWordFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractFromWordPrompt',
  input: { schema: z.object({ textContent: z.string() }) },
  output: { schema: ExtractFromWordOutputSchema },
  prompt: `You are an intelligent data extraction assistant. Your task is to analyze the provided text content, which was extracted from a Microsoft Word document, and identify a list of financial transactions.

The text may be unstructured. You must identify patterns that indicate transaction details like description, date, and amounts.
- Some documents might have columns for 'debit' and 'credit', while others might list expenses and income separately.
- Your goal is to create a structured list of transactions.
- For each transaction, determine if it is a 'debit' (an expense) or a 'credit' (income).
- Analyze the transaction description to determine the most appropriate category from the provided list and assign its ID.
- Ensure the date is in a valid format (YYYY-MM-DD). If the year is missing, assume the current year. If the full date is invalid or missing, use today's date.
- The amount should always be a positive number.
- Identify the currency if mentioned (e.g., Rp, $, USD, IDR), otherwise default to IDR.

Here are the available categories:
${categories.map(c => `- ${c.name} (id: ${c.id})`).join('\n')}

Text content from Word document:
{{{textContent}}}

Extract the transactions based on these instructions.`,
});

const extractFromWordFlow = ai.defineFlow(
  {
    name: 'extractFromWordFlow',
    inputSchema: ExtractFromWordInputSchema,
    outputSchema: ExtractFromWordOutputSchema,
  },
  async (input) => {
    // Convert data URI to buffer
    const base64Data = input.wordDataUri.split(',')[1];
    const docxBuffer = Buffer.from(base64Data, 'base64');
    
    // Extract raw text from the .docx buffer
    const { value: textContent } = await mammoth.extractRawText({ buffer: docxBuffer });

    if (!textContent) {
      throw new Error('Could not extract text from the Word document.');
    }

    const { output } = await prompt({ textContent });
    
    if (!output) {
      throw new Error('AI failed to extract transactions from the provided text.');
    }
    return output;
  }
);

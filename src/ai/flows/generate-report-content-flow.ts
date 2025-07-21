
'use server';
/**
 * @fileOverview An AI flow to generate a detailed work description for a report based on user-provided keywords.
 *
 * - generateReportContent - A function that handles the content generation process.
 * - GenerateReportContentInput - The input type for the generateReportContent function.
 * - GenerateReportContentOutput - The return type for the generateReportContent function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateReportContentInputSchema = z.object({
  keywords: z.string().describe('A few keywords or a short description of the work performed.'),
});
export type GenerateReportContentInput = z.infer<typeof GenerateReportContentInputSchema>;

const GenerateReportContentOutputSchema = z.object({
  content: z.string().describe('The detailed, professionally written work description.'),
});
export type GenerateReportContentOutput = z.infer<typeof GenerateReportContentOutputSchema>;

export async function generateReportContent(input: GenerateReportContentInput): Promise<GenerateReportContentOutput> {
  return generateReportContentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateReportContentPrompt',
  input: { schema: GenerateReportContentInputSchema },
  output: { schema: GenerateReportContentOutputSchema },
  prompt: `You are an expert technical writer. Based on the following keywords or short description, generate a detailed and professional activity/work description suitable for a formal service report. Elaborate on the actions taken and provide a clear summary.

Keywords: {{{keywords}}}`,
});

const generateReportContentFlow = ai.defineFlow(
  {
    name: 'generateReportContentFlow',
    inputSchema: GenerateReportContentInputSchema,
    outputSchema: GenerateReportContentOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error('AI failed to generate content.');
    }
    return output;
  }
);

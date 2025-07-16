'use server';

/**
 * @fileOverview Suggests appropriate fonts for headers and body text based on the theme.
 *
 * - suggestFonts - A function that handles the font suggestion process.
 * - SuggestFontsInput - The input type for the suggestFonts function.
 * - SuggestFontsOutput - The return type for the suggestFonts function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestFontsInputSchema = z.object({
  theme: z
    .string()
    .describe('The theme for which fonts are to be suggested.'),
});
export type SuggestFontsInput = z.infer<typeof SuggestFontsInputSchema>;

const SuggestFontsOutputSchema = z.object({
  headerFont: z.string().describe('The suggested font for headers.'),
  bodyFont: z.string().describe('The suggested font for body text.'),
  headerFontDetail: z.string().optional().describe('Font detail for the headerFont'),
  bodyFontDetail: z.string().optional().describe('Font detail for the bodyFont'),
});
export type SuggestFontsOutput = z.infer<typeof SuggestFontsOutputSchema>;

export async function suggestFonts(input: SuggestFontsInput): Promise<SuggestFontsOutput> {
  return suggestFontsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestFontsPrompt',
  input: {schema: SuggestFontsInputSchema},
  output: {schema: SuggestFontsOutputSchema},
  prompt: `You are a font expert. Suggest appropriate fonts for headers and body text based on the given theme.

Theme: {{{theme}}}

Given the theme, suggest fonts that will make the web site look consistent and professional.
`, config: {
    safetySettings: [
      {
        category: 'HARM_CATEGORY_HATE_SPEECH',
        threshold: 'BLOCK_ONLY_HIGH',
      },
      {
        category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
        threshold: 'BLOCK_NONE',
      },
      {
        category: 'HARM_CATEGORY_HARASSMENT',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE',
      },
      {
        category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
        threshold: 'BLOCK_LOW_AND_ABOVE',
      },
    ],
  }
});

const suggestFontsFlow = ai.defineFlow(
  {
    name: 'suggestFontsFlow',
    inputSchema: SuggestFontsInputSchema,
    outputSchema: SuggestFontsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

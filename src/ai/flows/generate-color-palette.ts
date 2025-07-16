'use server';

/**
 * @fileOverview A color palette generation AI agent.
 *
 * - generateColorPalette - A function that handles the color palette generation process.
 * - GenerateColorPaletteInput - The input type for the generateColorPalette function.
 * - GenerateColorPaletteOutput - The return type for the generateColorPalette function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateColorPaletteInputSchema = z.object({
  theme: z
    .string()
    .describe(
      'A description of the theme to generate the color palette for, e.g., "technical and futuristic".'
    ),
});
export type GenerateColorPaletteInput = z.infer<
  typeof GenerateColorPaletteInputSchema
>;

const GenerateColorPaletteOutputSchema = z.object({
  primaryColor: z.string().describe('The primary color in hex format.'),
  secondaryColor: z.string().describe('The secondary color in hex format.'),
  accentColor1: z.string().describe('The first accent color in hex format.'),
  accentColor2: z.string().describe('The second accent color in hex format.'),
  backgroundColor: z.string().describe('The background color in hex format.'),
});
export type GenerateColorPaletteOutput = z.infer<
  typeof GenerateColorPaletteOutputSchema
>;

export async function generateColorPalette(
  input: GenerateColorPaletteInput
): Promise<GenerateColorPaletteOutput> {
  return generateColorPaletteFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateColorPalettePrompt',
  input: {schema: GenerateColorPaletteInputSchema},
  output: {schema: GenerateColorPaletteOutputSchema},
  prompt: `You are an expert color palette generator for web applications.

  You will generate a color palette based on the following theme: {{{theme}}}.

  The palette should include a primary color, a secondary color, two accent colors, and a background color. Return each color in hex format.
  `,
});

const generateColorPaletteFlow = ai.defineFlow(
  {
    name: 'generateColorPaletteFlow',
    inputSchema: GenerateColorPaletteInputSchema,
    outputSchema: GenerateColorPaletteOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

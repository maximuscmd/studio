'use server';

import { generateColorPalette, GenerateColorPaletteOutput } from '@/ai/flows/generate-color-palette';
import { suggestFonts, SuggestFontsOutput } from '@/ai/flows/suggest-fonts';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';

const generateColorPaletteSchema = z.object({
  theme: z.string().min(3, { message: 'Theme must be at least 3 characters long.' }),
});

export async function generateColorPaletteAction(
  prevState: any,
  formData: FormData
): Promise<{ message: string; colors: GenerateColorPaletteOutput | null; error: string | null }> {
  const validatedFields = generateColorPaletteSchema.safeParse({
    theme: formData.get('theme'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Validation failed.',
      colors: null,
      error: validatedFields.error.flatten().fieldErrors.theme?.[0] || 'Invalid theme',
    };
  }
  
  try {
    const colors = await generateColorPalette(validatedFields.data);
    return { message: 'Success', colors, error: null };
  } catch(e) {
    return { message: 'Failed to generate colors', colors: null, error: 'An error occurred. Please try again.' };
  }
}

const suggestFontsSchema = z.object({
  theme: z.string().min(3, { message: 'Theme must be at least 3 characters long.' }),
});

export async function suggestFontsAction(
  prevState: any,
  formData: FormData
): Promise<{ message: string; fonts: SuggestFontsOutput | null; error: string | null }> {
  const validatedFields = suggestFontsSchema.safeParse({
    theme: formData.get('theme'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Validation failed.',
      fonts: null,
      error: validatedFields.error.flatten().fieldErrors.theme?.[0] || 'Invalid theme',
    };
  }

  try {
    const fonts = await suggestFonts(validatedFields.data);
    return { message: 'Success', fonts, error: null };
  } catch (e) {
    return { message: 'Failed to suggest fonts', fonts: null, error: 'An error occurred. Please try again.' };
  }
}

import { z } from 'zod';

const contactPersonSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  occupation: z.string().optional(),
});

// Skema untuk validasi formulir (tanpa ID)
export const clientFormSchema = z.object({
  name: z.string().min(2, { message: "Company name must be at least 2 characters." }),
  code: z.string().optional(),
  email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  contactPersons: z.array(contactPersonSchema).optional(),
});

// Tipe data klien lengkap (dengan ID)
export type Client = z.infer<typeof clientFormSchema> & { id: string };

// Skema lengkap klien (dengan ID)
export const clientSchema = clientFormSchema.extend({
  id: z.string(),
});

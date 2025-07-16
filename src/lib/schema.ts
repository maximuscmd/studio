import { z } from 'zod';

// Schema untuk data klien, sekarang dengan ID.
export const clientSchema = z.object({
  id: z.string().optional(), // ID akan dibuat di server
  name: z.string().min(2, { message: "Company name must be at least 2 characters." }),
  email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
});

export type Client = z.infer<typeof clientSchema> & { id: string };

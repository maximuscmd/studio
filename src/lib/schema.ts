
import { z } from 'zod';

const contactPersonSchema = z.object({
  firstName: z.string().min(1, { message: "First name is required." }),
  lastName: z.string().optional(),
  email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  occupation: z.string().optional(),
});
export type ContactPerson = z.infer<typeof contactPersonSchema>;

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

// Engineer schema
export const engineerFormSchema = z.object({
  firstName: z.string().min(2, { message: "First name must be at least 2 characters." }),
  lastName: z.string().optional(),
  code: z.string().optional(),
  email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  specialization: z.string().optional(),
});

export type Engineer = z.infer<typeof engineerFormSchema> & { id: string };

export const engineerSchema = engineerFormSchema.extend({
  id: z.string(),
});

// Report Schema (Legacy - from report-data)
export const reportFormSchema = z.object({
  title: z.string().min(3, { message: "Report title must be at least 3 characters." }),
  reportNumber: z.string().optional(),
  reportDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  clientId: z.string({ required_error: "Please select a client." }).min(1, { message: "Please select a client." }),
  engineerIds: z.array(z.string()).min(1, { message: "Please select at least one engineer." }),
  content: z.string().optional(),
});

export type Report = {
    id: string;
    reportNumber?: string;
    title: string;
    client: Client;
    engineerIds: string[];
    reportDate: string; 
    content?: string;
};

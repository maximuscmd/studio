import { z } from 'zod';

const contactPersonSchema = z.object({
  firstName: z.string(),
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

// Report Schema

// Schema for the client data embedded within a report
const reportClientSchema = z.object({
    name: z.string().min(2, { message: "Company name must be at least 2 characters." }),
    code: z.string().optional(),
    email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
    phone: z.string().optional(),
    address: z.string().optional(),
});

export const reportFormSchema = z.object({
    reportNumber: z.string().optional(),
    title: z.string().min(3, { message: "Report title must be at least 3 characters." }),
    client: reportClientSchema,
    engineerIds: z.array(z.string()).min(1, { message: "Please select at least one engineer." }),
    reportDate: z.date({ required_error: "A report date is required."}),
    content: z.string().optional(),
});

export type Report = Omit<z.infer<typeof reportFormSchema>, 'reportDate'> & { id: string, reportDate: string };

// We need a specific type for form values because react-hook-form handles dates as Date objects
export type ReportFormValues = z.infer<typeof reportFormSchema>;

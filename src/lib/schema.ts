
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


// New Activity Report Schema for "Data Input Laporan"
const fileSchema = z.object({
  name: z.string(),
  type: z.string(),
  size: z.number(),
});

export const activityReportSchema = z.object({
  reportCode: z.string(),
  projectName: z.string().min(3, { message: "Project name is required." }),
  clientId: z.string().min(1, { message: "Client is required." }),
  employeeId: z.string().min(1, { message: "Employee is required." }),
  date: z.date({ required_error: "Date is required." }),
  activity: z.string().min(10, { message: "Activity description is required." }),
  startTime: z.date({ required_error: "Start time is required." }),
  endTime: z.date({ required_error: "End time is required." }),
  notes: z.string().optional(),
  signature: z.string({ required_error: "Signature is required." }).min(1, "Signature is required."),
  attachments: z.array(fileSchema).optional(),
}).refine(data => data.endTime > data.startTime, {
  message: "End time must be after start time.",
  path: ["endTime"],
});

export type ActivityReport = z.infer<typeof activityReportSchema> & { id: string };

    

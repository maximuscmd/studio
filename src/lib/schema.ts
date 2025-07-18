
import { z } from 'zod';

const contactPersonSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  occupation: z.string().optional(),
});
export type ContactPerson = z.infer<typeof contactPersonSchema>;

// Schema for form validation (without ID)
export const clientFormSchema = z.object({
  name: z.string().min(2, { message: "Company name must be at least 2 characters." }),
  code: z.string().optional(),
  email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  contactPersons: z.array(contactPersonSchema).optional(),
});

// Full client data type (with ID)
export type Client = z.infer<typeof clientFormSchema> & { 
  id: string;
  createdAt?: Date;
  updatedAt?: Date;
};

// Full client schema (with ID)
export const clientSchema = clientFormSchema.extend({
  id: z.string(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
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

export type Engineer = z.infer<typeof engineerFormSchema> & { 
  id: string;
  createdAt?: Date;
  updatedAt?: Date;
};

export const engineerSchema = engineerFormSchema.extend({
  id: z.string(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

// Device schema
export const deviceFormSchema = z.object({
  name: z.string().min(2, { message: "Device name must be at least 2 characters." }),
  clientName: z.string().min(1, { message: "Client name is required." }),
  location: z.string().optional(),
  serialNumber: z.string().optional(),
  type: z.string().optional(),
  brand: z.string().optional(),
  model: z.string().optional(),
  description: z.string().optional(),
});

export type Device = z.infer<typeof deviceFormSchema> & {
  id: string;
  client?: Client;
  createdAt?: Date;
  updatedAt?: Date;
};

export const deviceSchema = deviceFormSchema.extend({
  id: z.string(),
  client: clientSchema.optional(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});


// Schema for manually entered engineer in report
export const manualEngineerSchema = z.object({
  firstName: z.string().min(1, { message: "First name is required." }),
  lastName: z.string().optional(),
  specialization: z.string().optional(),
  id: z.string().optional(),
  code: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
});
export type ManualEngineer = z.infer<typeof manualEngineerSchema>;

const attachmentSchema = z.object({
  name: z.string(),
  type: z.string(),
  url: z.string().url(), // URL from Firebase Storage
  path: z.string(), // Path in Firebase Storage for deletion
});
export type Attachment = z.infer<typeof attachmentSchema>;

const workSchema = z.object({
  date: z.date({ required_error: "A work date is required." }),
  machineName: z.string().optional(),
  content: z.string().min(10, { message: "The report content must be at least 10 characters." }),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  totalTime: z.string().optional(),
  engineer: manualEngineerSchema.refine(data => !!data.firstName, {
    message: "Engineer name is required.",
    path: ["firstName"],
  }),
  attachments: z.array(attachmentSchema).optional(),
});

export type Work = z.infer<typeof workSchema>;

// Report schema
export const reportFormSchema = z.object({
  id: z.string().optional(), // for editing
  title: z.string().min(3, { message: "Report title must be at least 3 characters." }),
  reportCode: z.string().optional(),
  date: z.date({ required_error: "A report date is required." }),
  clientName: z.string().min(1, { message: "A client name must be entered." }),
  works: z.array(workSchema).min(1, { message: "At least one work report is required." }),
  signature: z.string().optional(),
});

export type Report = { 
  id: string,
  title: string,
  reportCode?: string,
  date: Date,
  createdAt: Date,
  updatedAt?: Date,
  clientName: string,
  client?: Client, // The full client object, optional if manually entered
  works: Work[],
  signature?: string;
};


import { z } from 'zod';

const contactPersonSchema = z.object({
  id: z.string().optional(),
  username: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  occupation: z.string().optional(),
  securityCode: z.string().optional(),
  domicile: z.string().optional(),
  placeOfBirth: z.string().optional(),
  dateOfBirth: z.string().optional().nullable(),
  ktpPhoto: z.string().optional(),
  profilePhoto: z.string().optional(),
  organizationId: z.string().optional(), // Added for multi-tenancy
});
export type ContactPerson = z.infer<typeof contactPersonSchema>;

export const clientFormSchema = z.object({
  name: z.string().min(2, { message: "Company name must be at least 2 characters." }),
  code: z.string().optional(),
  email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  sector: z.string().optional(), // Added for company sector
  contactPersons: z.array(contactPersonSchema).optional(),
});

export type Client = z.infer<typeof clientFormSchema> & { 
  id: string;
  organizationId?: string; // An organization IS a client for the system admin, but not for itself.
  createdAt?: Date | any;
  updatedAt?: Date | any;
};

export const engineerFormSchema = z.object({
  username: z.string().min(3, { message: "Username must be at least 3 characters." }),
  firstName: z.string().min(2, { message: "First name must be at least 2 characters." }),
  lastName: z.string().optional(),
  companyName: z.string().optional(),
  code: z.string().optional(),
  email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  specialization: z.string().optional(),
  securityCode: z.string().min(4, "Security code must be at least 4 digits."),
  role: z.enum(['admin', 'engineer']).default('engineer').optional(),
  domicile: z.string().optional(),
  placeOfBirth: z.string().optional(),
  dateOfBirth: z.string().optional().nullable(),
  ktpPhoto: z.string().optional(),
  profilePhoto: z.string().optional(),
});

export const engineerRegistrationSchema = engineerFormSchema.extend({
    confirmSecurityCode: z.string().min(4, "Please confirm your security code."),
}).refine(data => data.securityCode === data.confirmSecurityCode, {
    message: "Security codes do not match.",
    path: ["confirmSecurityCode"],
});

export type Engineer = z.infer<typeof engineerFormSchema> & { 
  id: string;
  organizationId: string;
  createdAt?: Date | any;
  updatedAt?: Date | any;
};

export const technicianRegistrationRequestSchema = z.object({
  firstName: z.string().min(2, "First name is required."),
  lastName: z.string().min(2, "Last name is required."),
  username: z.string().min(1, "Username is required."),
  email: z.string().email("Invalid email address."),
  phone: z.string().min(5, "Phone number is required."),
  specialization: z.string().optional(),
  companyName: z.string().optional(),
});

export const clientRegistrationRequestSchema = z.object({
  clientId: z.string().min(1, "Please select your company."),
  firstName: z.string().min(2, "First name is required."),
  lastName: z.string().min(2, "Last name is required."),
  username: z.string().min(3, "Username must be at least 3 characters."),
  email: z.string().email("Invalid email address."),
  phone: z.string().min(5, "Phone number is required."),
  occupation: z.string().min(2, "Your position/occupation is required."),
});

export const clientContactRegistrationSchema = z.object({
    clientId: z.string().min(1, "Please select a client company."),
    firstName: z.string().min(2, "First name is required."),
    lastName: z.string().optional(),
    username: z.string().min(3, "Username must be at least 3 characters."),
    email: z.string().email("Invalid email address.").optional().or(z.literal('')),
    phone: z.string().optional(),
    occupation: z.string().optional(),
    securityCode: z.string().min(4, "Security code must be at least 4 digits."),
});

export const manualEngineerSchema = z.object({
  firstName: z.string().min(1, { message: "First name is required." }),
  lastName: z.string().optional().default(''),
  specialization: z.string().optional().default(''),
});
export type ManualEngineer = z.infer<typeof manualEngineerSchema>;

const attachmentSchema = z.object({
  name: z.string(),
  type: z.string(),
  url: z.string(),
  comment: z.string().optional(),
});
export type Attachment = z.infer<typeof attachmentSchema>;

export const activitySchema = z.object({
  content: z.string().min(1, { message: "The report content is required." }),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  totalTime: z.string().optional(),
  attachments: z.array(attachmentSchema).optional(),
});
export type Activity = z.infer<typeof activitySchema>;

export const workSchema = z.object({
  date: z.date({ required_error: "A work date is required." }),
  machineName: z.string().optional(),
  engineer: manualEngineerSchema,
  activities: z.array(activitySchema).min(1, "At least one activity is required per work entry."),
});
export type Work = z.infer<typeof workSchema>;

const approvalSchema = z.object({
  signature: z.string().optional(),
  name: z.string().optional(),
  position: z.string().optional(),
  signatureRequestedAt: z.date().optional(),
});
export type Approval = z.infer<typeof approvalSchema>;

export const reportFormSchema = z.object({
  title: z.string().min(3, { message: "Report title must be at least 3 characters." }),
  reportCode: z.string().optional(),
  date: z.date({ required_error: "A report date is required." }),
  clientName: z.string().min(1, { message: "A client name must be entered." }),
  works: z.array(workSchema).min(1, { message: "At least one work entry is required." }),
  signature: z.string().optional(),
  approvals: z.array(approvalSchema).optional(),
  ownerId: z.string().optional(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});
export type ReportFormValues = z.infer<typeof reportFormSchema>;

export type ReportFormData = ReportFormValues & {
  client: Partial<Client>;
}

export type Report = ReportFormData & { 
  id: string;
  organizationId: string;
  isArchived?: boolean;
  folderId?: string | null;
  ownerId?: string;
};

export const folderSchema = z.object({
  name: z.string().min(1, { message: "Folder name cannot be empty." }),
});

export type Folder = {
  id: string;
  name: string;
  createdAt: Date;
  parentId?: string | null;
  organizationId: string;
};

export type Category = {
  id: string;
  name: string;
};

export const transactionSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, 'Description is required'),
  amount: z.number().positive('Amount must be positive'),
  type: z.enum(['credit', 'debit']),
  date: z.date(),
  categoryId: z.string().min(1, 'Category is required'),
  currency: z.string().min(3, 'Currency is required'),
});
export type Transaction = z.infer<typeof transactionSchema>;

export const archivedPdfSchema = z.object({
  id: z.string(),
  name: z.string(),
  dataUrl: z.string(),
  createdAt: z.date(),
  folderId: z.string().optional(),
  sourceReport: z.object({
    id: z.string(),
    title: z.string(),
  }),
});
export type ArchivedPdf = z.infer<typeof archivedPdfSchema>;


export const expenseReportFormSchema = z.object({
  reportId: z.string().optional(),
  title: z.string().min(1, 'Report Title is required'),
  clientId: z.string().optional(),
  engineerId: z.string().optional(),
  engineerSignature: z.string().optional(),
  transactions: z.array(transactionSchema).min(1, { message: 'At least one transaction is required' }),
  ownerId: z.string().optional(),
});
export type ExpenseReportFormValues = z.infer<typeof expenseReportFormSchema>;

export type ExpenseReport = ExpenseReportFormValues & {
  id: string;
  organizationId: string;
  createdAt: Date;
  updatedAt: Date;
  isArchived?: boolean;
  folderId?: string | null;
  ownerId?: string;
};

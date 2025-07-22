import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { format } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatWhatsAppLink(phone: string, text?: string) {
  // Remove all non-digit characters from phone number
  const cleanedPhone = phone.replace(/\D/g, '');
  const baseUrl = `https://wa.me/${cleanedPhone}`;
  
  if (text) {
    return `${baseUrl}?text=${encodeURIComponent(text)}`;
  }
  
  return baseUrl;
}

export const safeFormatDate = (date: any) => {
    try {
        const d = date instanceof Date ? date : new Date(date);
        if (isNaN(d.getTime())) return 'Invalid date';
        return format(d, 'PPP');
    } catch {
        return 'No date';
    }
}

export const formatCurrency = (amount: number, currency: string) => {
    try {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
    } catch (e) {
      // Fallback for invalid currency code
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
};

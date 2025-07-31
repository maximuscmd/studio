
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { format } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatWhatsAppLink(phone: string, text?: string) {
  // Prevent crash if phone is undefined or null
  if (!phone) {
    return '';
  }
  // Remove all non-digit characters from phone number
  const cleanedPhone = phone.replace(/\D/g, '');
  const baseUrl = `https://wa.me/${cleanedPhone}`;
  
  if (text) {
    return `${baseUrl}?text=${encodeURIComponent(text)}`;
  }
  
  return baseUrl;
}

export const safeFormatDate = (date: any, formatString: string = 'PPP') => {
    try {
        const d = date instanceof Date ? date : new Date(date);
        if (isNaN(d.getTime())) return 'Invalid date';
        return format(d, formatString);
    } catch {
        return 'No date';
    }
}

export const formatCurrency = (amount: number, currency: string) => {
    try {
      // Use a specific locale that's less likely to show symbols for common currencies if not desired, or adjust as needed.
      // 'de-DE' is often used to get currency code instead of symbol for EUR.
      // 'en-US' will show $ for USD.
      // Let's create a custom formatter for IDR to ensure 'Rp' prefix.
      if (currency === 'IDR') {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
      }
      return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
    } catch (e) {
      // Fallback for invalid currency code
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
};

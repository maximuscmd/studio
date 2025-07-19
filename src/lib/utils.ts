import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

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

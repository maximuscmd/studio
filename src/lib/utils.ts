import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatWhatsAppLink(phone: string) {
  // Remove all non-digit characters
  const cleanedPhone = phone.replace(/\D/g, '');
  // Prepend with the wa.me link structure
  return `https://wa.me/${cleanedPhone}`;
}

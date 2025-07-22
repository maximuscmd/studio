
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';

const BRANDING_STORAGE_KEY = 'companyBranding';

export interface BrandingSettings {
  text: string;
  color: string;
  fontSize: number;
  fontFamily: string;
}

const defaultBranding: BrandingSettings = {
  text: 'SOLNA',
  color: '#2563eb', // Equivalent to primary color
  fontSize: 36,
  fontFamily: 'Space Grotesk',
};

interface BrandingContextType {
  branding: BrandingSettings;
  loading: boolean;
  updateBranding: (newBranding: Partial<BrandingSettings>) => void;
  resetBranding: () => void;
}

const BrandingContext = createContext<BrandingContextType | undefined>(undefined);

export function BrandingProvider({ children }: { children: ReactNode }) {
  const [branding, setBranding] = useState<BrandingSettings>(defaultBranding);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    try {
      const storedBranding = localStorage.getItem(BRANDING_STORAGE_KEY);
      if (storedBranding) {
        const parsedBranding = JSON.parse(storedBranding);
        setBranding({ ...defaultBranding, ...parsedBranding });
      } else {
        setBranding(defaultBranding);
      }
    } catch (error) {
      console.error("Failed to load branding from localStorage", error);
      setBranding(defaultBranding);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateBranding = useCallback((newBranding: Partial<BrandingSettings>) => {
    setBranding(prev => {
      const updated = { ...prev, ...newBranding };
      localStorage.setItem(BRANDING_STORAGE_KEY, JSON.stringify(updated));
      // Dispatch storage event to notify other tabs
      window.dispatchEvent(new StorageEvent('storage', { key: BRANDING_STORAGE_KEY }));
      return updated;
    });
  }, []);

  const resetBranding = useCallback(() => {
    localStorage.removeItem(BRANDING_STORAGE_KEY);
    setBranding(defaultBranding);
    window.dispatchEvent(new StorageEvent('storage', { key: BRANDING_STORAGE_KEY }));
    toast({
        title: "Branding Reset",
        description: "Branding settings have been reset to their default values."
    })
  }, [toast]);

  return (
    <BrandingContext.Provider value={{ branding, loading, updateBranding, resetBranding }}>
      {children}
    </BrandingContext.Provider>
  );
}

export function useBranding() {
  const context = useContext(BrandingContext);
  if (context === undefined) {
    throw new Error('useBranding must be used within a BrandingProvider');
  }
  return context;
}

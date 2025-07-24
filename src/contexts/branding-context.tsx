
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';

const BRANDING_STORAGE_KEY = 'companyBranding';
const LOGO_STORAGE_KEY = 'company-logo';
const BRANDING_STORAGE_EVENT = 'branding-storage-changed';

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
  logo: string | null;
  loading: boolean;
  updateBranding: (newBranding: Partial<BrandingSettings>) => void;
  resetBranding: () => void;
  setLogo: (newLogo: string | null) => void;
}

const BrandingContext = createContext<BrandingContextType | undefined>(undefined);

const triggerStorageUpdate = () => {
    window.dispatchEvent(new Event(BRANDING_STORAGE_EVENT));
};

export function BrandingProvider({ children }: { children: ReactNode }) {
  const [branding, setBranding] = useState<BrandingSettings>(defaultBranding);
  const [logo, setLogo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const loadData = useCallback(() => {
    setLoading(true);
    try {
      const storedBranding = localStorage.getItem(BRANDING_STORAGE_KEY);
      if (storedBranding) {
        const parsedBranding = JSON.parse(storedBranding);
        setBranding({ ...defaultBranding, ...parsedBranding });
      } else {
        setBranding(defaultBranding);
      }
      
      const storedLogo = localStorage.getItem(LOGO_STORAGE_KEY);
      if (storedLogo) {
        setLogo(storedLogo);
      }
    } catch (error) {
      console.error("Failed to load branding from localStorage", error);
      setBranding(defaultBranding);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();

    const handleStorageChange = () => {
        loadData();
    };

    window.addEventListener(BRANDING_STORAGE_EVENT, handleStorageChange);
    // Also listen to the standard storage event for cross-tab sync
    window.addEventListener('storage', (e) => {
      if (e.key === BRANDING_STORAGE_KEY || e.key === LOGO_STORAGE_KEY) {
        handleStorageChange();
      }
    });

    return () => {
      window.removeEventListener(BRANDING_STORAGE_EVENT, handleStorageChange);
       window.removeEventListener('storage', (e) => {
        if (e.key === BRANDING_STORAGE_KEY || e.key === LOGO_STORAGE_KEY) {
          handleStorageChange();
        }
      });
    };
  }, [loadData]);

  const updateBranding = useCallback((newBranding: Partial<BrandingSettings>) => {
    setBranding(prev => {
      const updated = { ...prev, ...newBranding };
      localStorage.setItem(BRANDING_STORAGE_KEY, JSON.stringify(updated));
      triggerStorageUpdate(); // Notify other components/tabs
      return updated;
    });
  }, []);

  const resetBranding = useCallback(() => {
    localStorage.removeItem(BRANDING_STORAGE_KEY);
    setBranding(defaultBranding);
    triggerStorageUpdate();
    toast({
        title: "Branding Reset",
        description: "Branding settings have been reset to their default values."
    })
  }, [toast]);
  
  const handleSetLogo = useCallback((newLogo: string | null) => {
    if (newLogo) {
      localStorage.setItem(LOGO_STORAGE_KEY, newLogo);
    } else {
      localStorage.removeItem(LOGO_STORAGE_KEY);
    }
    setLogo(newLogo);
    triggerStorageUpdate();
  }, []);

  return (
    <BrandingContext.Provider value={{ branding, logo, loading, updateBranding, resetBranding, setLogo: handleSetLogo }}>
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

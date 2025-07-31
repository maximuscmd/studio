
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { useAuth } from './auth-context';

const BRANDING_COLLECTION_NAME = 'organizations'; 

export interface BrandingSettings {
  text: string;
  color: string;
  fontSize: number;
  fontFamily: string;
  logo: string | null;
}

const defaultBranding: BrandingSettings = {
  text: 'SOLNA',
  color: '#2563eb',
  fontSize: 36,
  fontFamily: 'Space Grotesk',
  logo: null,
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

export function BrandingProvider({ children }: { children: ReactNode }) {
  const [branding, setBranding] = useState<BrandingSettings>(defaultBranding);
  const [logo, setLogo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { authenticatedTechnician, loading: authLoading } = useAuth();
  
  const organizationId = authenticatedTechnician?.organizationId;

  const updateBranding = useCallback(async (newBranding: Partial<BrandingSettings>) => {
    if (!db || !organizationId) return;
    const docRef = doc(db, BRANDING_COLLECTION_NAME, organizationId);
    try {
        await setDoc(docRef, newBranding, { merge: true });
    } catch (error) {
        console.error("Error updating branding:", error);
        toast({ title: 'Error', description: 'Could not save branding settings.', variant: 'destructive' });
    }
  }, [organizationId, toast]);

  const setLogoCallback = useCallback((newLogo: string | null) => {
    updateBranding({ logo: newLogo });
  }, [updateBranding]);


  useEffect(() => {
    if (authLoading || !organizationId || !db) {
        setBranding(defaultBranding);
        setLogo(null);
        setLoading(false);
        return;
    }
    
    setLoading(true);
    const docRef = doc(db, BRANDING_COLLECTION_NAME, organizationId);

    const unsubscribe = onSnapshot(docRef, 
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          const settings: BrandingSettings = {
              text: data.text || defaultBranding.text,
              color: data.color || defaultBranding.color,
              fontSize: data.fontSize || defaultBranding.fontSize,
              fontFamily: data.fontFamily || defaultBranding.fontFamily,
              logo: data.logo || null,
          };
          setBranding(settings);
          setLogo(settings.logo);
        } else {
          // If no settings exist in Firestore for this org, initialize with defaults
          setBranding(defaultBranding);
          setLogo(null);
          if (authenticatedTechnician?.role === 'admin') {
             setDoc(docRef, { name: authenticatedTechnician.companyName || 'My Company', ...defaultBranding }, { merge: true }).catch(e => console.error("Could not init branding for org", e));
          }
        }
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching branding settings:", error);
        toast({ title: "Error", description: "Could not load branding data.", variant: "destructive" });
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [organizationId, authLoading, toast, authenticatedTechnician]);


  const resetBranding = useCallback(async () => {
    if (!db || !organizationId) return;
    try {
        await updateBranding(defaultBranding);
        toast({ title: "Branding Reset", description: "Branding settings have been reset to default." });
    } catch(e) {
        toast({ title: 'Error', description: 'Could not reset branding.', variant: 'destructive' });
    }
  }, [organizationId, updateBranding, toast]);

  return (
    <BrandingContext.Provider value={{ branding, logo, loading, updateBranding, resetBranding, setLogo: setLogoCallback }}>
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

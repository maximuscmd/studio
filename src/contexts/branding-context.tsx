
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { collection, doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { useAuth } from './auth-context';

const BRANDING_DOC_ID = 'app_branding_settings';
const BRANDING_COLLECTION_NAME = 'settings';

export interface BrandingSettings {
  text: string;
  color: string;
  fontSize: number;
  fontFamily: string;
  logo: string | null;
}

const defaultBranding: BrandingSettings = {
  text: 'SOLNA',
  color: '#2563eb', // Equivalent to primary color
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
  const { isAdmin, loading: authLoading } = useAuth();


  const updateBranding = useCallback(async (newBranding: Partial<BrandingSettings>) => {
    if (!db) return;
    const docRef = doc(db, BRANDING_COLLECTION_NAME, BRANDING_DOC_ID);
    try {
        const currentData = { ...branding, ...newBranding };
        await setDoc(docRef, currentData, { merge: true });
        // The onSnapshot listener will update the state automatically.
    } catch (error) {
        console.error("Error updating branding:", error);
        toast({ title: 'Error', description: 'Could not save branding settings.', variant: 'destructive' });
    }
  }, [branding, toast]);

  const setLogoCallback = useCallback((newLogo: string | null) => {
    updateBranding({ logo: newLogo });
  }, [updateBranding]);


  useEffect(() => {
    if (authLoading || !db) {
        setLoading(false);
        return;
    }
    
    setLoading(true);
    const docRef = doc(db, BRANDING_COLLECTION_NAME, BRANDING_DOC_ID);

    const unsubscribe = onSnapshot(docRef, 
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as BrandingSettings;
          setBranding(data);
          setLogo(data.logo || null);
        } else {
          // If no settings exist in Firestore, initialize with defaults
          setBranding(defaultBranding);
          setLogo(null);
          if(isAdmin) { // Only admin can create the initial doc
             setDoc(docRef, defaultBranding).catch(e => console.error("Could not init branding", e));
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
  }, [isAdmin, authLoading, toast]);


  const resetBranding = useCallback(async () => {
    if (!db) return;
    try {
        await setDoc(doc(db, BRANDING_COLLECTION_NAME, BRANDING_DOC_ID), defaultBranding);
        toast({ title: "Branding Reset", description: "Branding settings have been reset." });
    } catch(e) {
        toast({ title: 'Error', description: 'Could not reset branding.', variant: 'destructive' });
    }
  }, [toast]);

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


'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, onSnapshot, collection, query, limit, getDocs } from 'firebase/firestore';
import type { Engineer } from '@/lib/schema';

const BRANDING_COLLECTION_NAME = 'clients'; 
const TECHNICIAN_AUTH_KEY = 'auth-technician';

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
  organizationId: string | null; // Expose organizationId
  updateBranding: (newBranding: Partial<BrandingSettings>) => void;
  resetBranding: () => void;
  setLogo: (newLogo: string | null) => void;
}

const BrandingContext = createContext<BrandingContextType | undefined>(undefined);

export function BrandingProvider({ children }: { children: ReactNode }) {
  const [branding, setBranding] = useState<BrandingSettings>(defaultBranding);
  const [logo, setLogo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const { toast } = useToast();

  const updateBranding = useCallback(async (newBranding: Partial<BrandingSettings>) => {
    if (!db || !organizationId) return;
    const docRef = doc(db, BRANDING_COLLECTION_NAME, organizationId);
    try {
        const updateData: Partial<BrandingSettings> & { name?: string } = { ...newBranding };
        if (newBranding.text) {
          updateData.name = newBranding.text;
        }

        await setDoc(docRef, updateData, { merge: true });
    } catch (error) {
        console.error("Error updating branding:", error);
        toast({ title: 'Error', description: 'Could not save branding settings.', variant: 'destructive' });
    }
  }, [organizationId, toast]);

  const setLogoCallback = useCallback((newLogo: string | null) => {
    updateBranding({ logo: newLogo });
  }, [updateBranding]);


  useEffect(() => {
    let orgIdToFetch: string | null | undefined = null;
    
    if (typeof window !== 'undefined') {
      try {
        const storedTechnicianData = sessionStorage.getItem(TECHNICIAN_AUTH_KEY);
        if (storedTechnicianData) {
            const storedTechnician: Engineer = JSON.parse(storedTechnicianData);
            orgIdToFetch = storedTechnician.organizationId;
        }
      } catch (e) {
        console.error("Could not parse technician data from session storage", e);
      }
    }
    
    const fetchBranding = async (id: string | null) => {
        if (!db || !id) {
            setBranding(defaultBranding);
            setLogo(null);
            setOrganizationId(null);
            setLoading(false);
            return;
        }

        setLoading(true);
        const docRef = doc(db, BRANDING_COLLECTION_NAME, id);

        const unsubscribe = onSnapshot(docRef, 
          (docSnap) => {
            if (docSnap.exists()) {
              const data = docSnap.data();
              const settings: BrandingSettings = {
                  text: data.name || defaultBranding.text, // Use name as the branding text
                  color: data.color || defaultBranding.color,
                  fontSize: data.fontSize || defaultBranding.fontSize,
                  fontFamily: data.fontFamily || defaultBranding.fontFamily,
                  logo: data.logo || null,
              };
              setBranding(settings);
              setLogo(settings.logo);
              setOrganizationId(id);
            } else {
              setBranding(defaultBranding);
              setLogo(null);
            }
            setLoading(false);
          },
          (error) => {
            console.error("Error fetching branding settings:", error);
            setLoading(false);
          }
        );

        return unsubscribe;
    };
    
      if (orgIdToFetch) {
        fetchBranding(orgIdToFetch);
      } else {
        // If no user is logged in (e.g., on registration page), fetch the first organization as a default display.
        const fetchFirstOrg = async () => {
            if (!db) {
              setLoading(false);
              return;
            }
            const q = query(collection(db, BRANDING_COLLECTION_NAME), limit(1));
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                const firstOrgId = querySnapshot.docs[0].id;
                fetchBranding(firstOrgId);
            } else {
                setBranding(defaultBranding);
                setLogo(null);
                setOrganizationId(null);
                setLoading(false);
            }
        };
        fetchFirstOrg();
      }
    
  }, [toast]);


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
    <BrandingContext.Provider value={{ branding, logo, loading, organizationId, updateBranding, resetBranding, setLogo: setLogoCallback }}>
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

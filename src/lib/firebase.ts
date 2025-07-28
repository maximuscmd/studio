
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getFirestore, enableIndexedDbPersistence, Firestore } from 'firebase/firestore';

// This type can be moved to a more appropriate file if needed
export type FirebaseConfig = {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
};

// This configuration is now read directly from environment variables
// made available by Next.js.
const firebaseConfig: FirebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let app: FirebaseApp | null = null;
let db: Firestore | null = null;

// Function to initialize Firebase on the client side
const initializeFirebase = () => {
  if (getApps().length === 0 && firebaseConfig.apiKey) {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);

    if (typeof window !== 'undefined' && !(window as any)._firestorePersistenceEnabled) {
      enableIndexedDbPersistence(db).catch((err) => {
        if (err.code === 'failed-precondition') {
          console.warn('Firestore persistence failed: Multiple tabs open.');
        } else if (err.code === 'unimplemented') {
          console.warn('Firestore persistence failed: Browser does not support this feature.');
        }
      });
      (window as any)._firestorePersistenceEnabled = true;
    }
  } else if (getApps().length > 0) {
    app = getApp();
    db = getFirestore(app);
  }
};

// Initialize on module load
initializeFirebase();

// Getter function for the database instance
export const getDb = (): Firestore => {
  if (!db) {
    // This can happen if the initialization failed due to missing config
    initializeFirebase(); // Try to initialize again
    if (!db) {
       throw new Error("Firestore has not been initialized. Check your Firebase config environment variables.");
    }
  }
  return db;
};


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

let app: FirebaseApp | null = null;
let db: Firestore | null = null;

// Function to initialize Firebase on the client side
export const initializeFirebaseClient = (config: FirebaseConfig): void => {
  if (app) {
    return; // Already initialized
  }
  
  if (getApps().length === 0) {
    app = initializeApp(config);
  } else {
    app = getApp();
  }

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
};

// Getter function for the database instance
export const getDb = (): Firestore => {
  if (!db) {
    throw new Error("Firestore has not been initialized. Call initializeFirebaseClient first.");
  }
  return db;
};

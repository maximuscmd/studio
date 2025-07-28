
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getFirestore, enableIndexedDbPersistence, Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let app: FirebaseApp;
let db: Firestore;
let persistenceEnabled = false; // Flag to ensure we only try to enable it once

// This function ensures Firebase is initialized, but only once.
const initializeFirebase = () => {
  if (!getApps().length) {
    if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
      console.error('Firebase config is missing. Make sure .env.local is set up correctly.');
      return;
    }
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);

    // Enable offline persistence only on the client-side and only once
    if (typeof window !== 'undefined' && !persistenceEnabled) {
      enableIndexedDbPersistence(db).catch((err) => {
        if (err.code === 'failed-precondition') {
          console.warn('Firestore persistence failed: Multiple tabs open. Offline data will not be available across tabs.');
        } else if (err.code === 'unimplemented') {
          console.warn('Firestore persistence failed: Browser does not support this feature.');
        }
      });
      persistenceEnabled = true; // Set flag to prevent re-attempts
    }
  } else {
    app = getApp();
    db = getFirestore(app);
  }
};

// Getter function for the database instance that throws if not initialized.
export const getDb = (): Firestore => {
  if (!db) {
    initializeFirebase();
  }
  if (!db) {
    // This check runs after attempting to initialize. If db is still not available, it's a critical config error.
    throw new Error("Firestore has not been initialized. Check your Firebase config environment variables.");
  }
  return db;
};

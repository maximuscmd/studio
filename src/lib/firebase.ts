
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

// This function initializes Firebase and should be called once.
const initializeFirebase = () => {
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    console.error('Firebase config is missing. Make sure .env.local file is set up correctly.');
    // In a production environment, you might want to throw an error or handle this differently.
    return;
  }

  if (!getApps().length) {
    try {
      app = initializeApp(firebaseConfig);
      db = getFirestore(app);
      if (typeof window !== 'undefined') {
        enableIndexedDbPersistence(db).catch((err) => {
          if (err.code === 'failed-precondition') {
            console.warn('Firestore persistence failed: Multiple tabs open. Offline data will not be available across tabs.');
          } else if (err.code === 'unimplemented') {
            console.warn('Firestore persistence failed: Browser does not support this feature.');
          }
        });
      }
    } catch (error) {
      console.error("Firebase initialization error:", error);
    }
  } else {
    app = getApp();
    db = getFirestore(app);
  }
};

// Call the initialization function immediately.
initializeFirebase();

// Getter function for the database instance that throws if not initialized.
export const getDb = (): Firestore => {
  if (!db) {
    // If db is still not initialized, try one more time or throw a clear error.
    if (getApps().length) {
       db = getFirestore(getApp());
    } else {
       throw new Error("Firestore has not been initialized. Check your Firebase config environment variables and app startup logs.");
    }
  }
  return db;
};

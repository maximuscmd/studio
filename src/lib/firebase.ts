
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getFirestore, enableIndexedDbPersistence, initializeFirestore, CACHE_SIZE_UNLIMITED, Firestore } from 'firebase/firestore';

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

// Check if all firebase config values are provided
const isConfigValid = firebaseConfig.apiKey && firebaseConfig.projectId;

if (isConfigValid) {
  if (getApps().length) {
    app = getApp();
  } else {
    app = initializeApp(firebaseConfig);
  }

  // @ts-ignore
  if (!global._firestoreInstance) {
    try {
      db = initializeFirestore(app, {
        cacheSizeBytes: CACHE_SIZE_UNLIMITED,
      });
      if (typeof window !== 'undefined') {
        enableIndexedDbPersistence(db).catch((err) => {
          if (err.code == 'failed-precondition') {
            console.warn(
              'Firestore: Multiple tabs open, persistence can only be enabled in one tab at a time.'
            );
          } else if (err.code == 'unimplemented') {
            console.warn(
              'Firestore: The current browser does not support all of the features required to enable persistence.'
            );
          } else {
            console.error("Firestore: Failed to enable persistence", err);
          }
        });
      }
      // @ts-ignore
      global._firestoreInstance = db;
    } catch(e) {
      console.error("Failed to initialize Firestore", e);
    }
  } else {
      // @ts-ignore
      db = global._firestoreInstance;
  }
} else {
  console.warn("Firebase configuration is missing. Please check your .env file. Firestore-related features will be disabled.");
}

// @ts-ignore
export { db };

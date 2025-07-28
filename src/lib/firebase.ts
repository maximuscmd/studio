
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, initializeFirestore, enableIndexedDbPersistence } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Check if all required environment variables are set
if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  console.error("Firebase config is missing. Please set up your .env file with the correct NEXT_PUBLIC_FIREBASE_... variables.");
}

// Initialize Firebase
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore with offline persistence
// This setup ensures that data can be written offline and will be synced when the connection is restored.
let db;
if (typeof window !== 'undefined') {
  try {
    db = initializeFirestore(app, {
      localCache: { kind: 'indexeddb' }
    });
    enableIndexedDbPersistence(db)
      .then(() => console.log('Firestore persistence enabled'))
      .catch((err) => {
        if (err.code == 'failed-precondition') {
          console.warn('Firestore persistence failed: Multiple tabs open, persistence can only be enabled in one tab at a time.');
        } else if (err.code == 'unimplemented') {
          console.warn('Firestore persistence failed: The current browser does not support all of the features required to enable persistence.');
        }
      });
  } catch (e) {
    console.error("Firestore initialization failed:", e);
    // Fallback to default in-memory firestore instance
    db = getFirestore(app);
  }
} else {
    // For server-side rendering, use the default in-memory instance
    db = getFirestore(app);
}


export { app, db };

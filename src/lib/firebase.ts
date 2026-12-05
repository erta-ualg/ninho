import { initializeApp, getApps, getApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Firebase configuration from the project setup
const firebaseConfig = {
  apiKey: "AIzaSyAoCLnfWfN7rpEbuHOiq-pByVrHV1h1UXs",
  authDomain: "meganinho-fc826.firebaseapp.com",
  projectId: "meganinho-fc826",
  messagingSenderId: "286122629194",
  appId: "1:286122629194:web:fbba84b19e48d703be6eb3",
};

// Initialize Firebase only once
let app: any;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

export const db = getFirestore(app);
export const auth = getAuth(app);

// Local development uses only the Firestore emulator; Auth stays on the real
// project so Google sign-in keeps working. Never enable this in production.
if (import.meta.env.VITE_USE_EMULATORS === "true") {
  connectFirestoreEmulator(db, "localhost", 8090);
}

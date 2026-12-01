import { initializeApp, getApps, getApp } from "firebase/app";
import { getStorage } from "firebase/storage";

let app;
if (getApps().length === 0) {
  // Initialize Firebase app
  app = initializeApp({
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  });
} else {
  // Use existing app if already initialized
  app = getApp();
}


const storage = getStorage(app);



// Export services
export {


  storage,

  app as firebaseApp
};

// export const firebaseApp = app;

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: 'AIzaSyCNDRrFb7R0G3lukOnORMOj1-6AV8rhOAE',
  authDomain: 'community-app-5a4d1.firebaseapp.com',
  projectId: 'community-app-5a4d1',
  storageBucket: 'community-app-5a4d1.firebasestorage.app',
  messagingSenderId: '1068329993869',
  appId: '1:1068329993869:web:87130665a386fab63004c4',
  measurementId: 'G-FKY6CC78TX',
  databaseURL: 'https://community-app-5a4d1-default-rtdb.firebaseio.com',
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth    = getAuth(app);
export const db      = getFirestore(app);
export const storage = getStorage(app);
export default app;

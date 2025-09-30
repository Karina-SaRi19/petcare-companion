// src/firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDNaQ30YztgqodXqFwbB_P79ObxdYWx864",
  authDomain: "prueba-b5ac1.firebaseapp.com",
  projectId: "prueba-b5ac1",
  storageBucket: "prueba-b5ac1.firebasestorage.app",
  messagingSenderId: "511875199057",
  appId: "1:511875199057:web:0a6043881a6689aa87c870"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

// Habilitar persistencia offline para Firestore
enableIndexedDbPersistence(db)
  .catch((err) => {
    if (err.code === 'failed-precondition') {
      console.error('Multiple tabs open, persistence can only be enabled in one tab at a time.');
    } else if (err.code === 'unimplemented') {
      console.error('The current browser does not support all of the features required to enable persistence');
    }
  });

export { db, storage };

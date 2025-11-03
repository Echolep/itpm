// firebase.js
import { initializeApp } from "firebase/app";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyB2yFkP-L46dMePYR-RLVjHPr4w0AT8eoU",
  authDomain: "itpm-5d880.firebaseapp.com",
  databaseURL: "https://itpm-5d880-default-rtdb.firebaseio.com",
  projectId: "itpm-5d880",
  storageBucket: "itpm-5d880.appspot.com",
  messagingSenderId: "681362453220",
  appId: "1:681362453220:web:903c885a117eb292eeb2f1",
  measurementId: "G-4E514EXS1C"
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Auth with AsyncStorage persistence
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

const db = getFirestore(app);
const realtimeDB = getDatabase(app);

export { auth, db, realtimeDB };
export default app;

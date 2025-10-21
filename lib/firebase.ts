import { initializeApp, getApps } from "firebase/app"
import { getAuth } from "firebase/auth"
import { getDatabase } from "firebase/database"
import { getStorage } from "firebase/storage"

const firebaseConfig = {
  apiKey: "AIzaSyBsjB3ynQuvXNIBGv0eyd955BU7M4eUWMI",
  authDomain: "product-admin-app-4ef4f.firebaseapp.com",
  databaseURL: "https://product-admin-app-4ef4f-default-rtdb.firebaseio.com",
  projectId: "product-admin-app-4ef4f",
  storageBucket: "product-admin-app-4ef4f.appspot.com",
  messagingSenderId: "670473542620",
  appId: "1:670473542620:web:c3b7e1d61ce4f887bb8d19",
  measurementId: "G-HKKMYXVK0T",
}

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]
export const auth = getAuth(app)
export const database = getDatabase(app)
export const storage = getStorage(app)

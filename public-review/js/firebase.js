// Replace with your Firebase Web App Configuration
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "AIzaSyB5tkqFWNLh7c82ighRsuw4LH5Zf147QIk",
  authDomain: "eklavya-bal-mela-2026.firebaseapp.com",
  projectId: "eklavya-bal-mela-2026",
  storageBucket: "eklavya-bal-mela-2026.firebasestorage.app",
  messagingSenderId: "154194191934",
  appId: "1:154194191934:web:1162736c7eef74837f536f"
};

export const API_BASE_URL = "https://your-backend-service.onrender.com/api";

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

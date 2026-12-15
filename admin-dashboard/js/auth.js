import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const firebaseConfig = {
  apiKeconst firebaseConfig = {
  apiKey: "AIzaSyB5tkqFWNLh7c82ighRsuw4LH5Zf147QIk",
  authDomain: "eklavya-bal-mela-2026.firebaseapp.com",
  projectId: "eklavya-bal-mela-2026",
  storageBucket: "eklavya-bal-mela-2026.firebasestorage.app",
  messagingSenderId: "154194191934",
  appId: "1:154194191934:web:1162736c7eef74837f536f"
};

export const API_BASE_URL = "https://bal-mela.onrender.com/api";
export const PUBLIC_REVIEW_URL = "https://review.eklavyapublicschool.edu.in/review.html";

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = null;

document.addEventListener("DOMContentLoaded", () => {
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.style.display = "none";
  }

  const themeBtn = document.getElementById("themeToggleBtn");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      document.documentElement.setAttribute("data-theme", dark ? "light" : "dark");
    });
  }

  const menuToggle = document.getElementById("menuToggle");
  const sidebar = document.getElementById("sidebar");
  if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", () => sidebar.classList.toggle("open"));
  }
});

export async function getAuthHeaders() {
  return {
    "Content-Type": "application/json"
  };
}

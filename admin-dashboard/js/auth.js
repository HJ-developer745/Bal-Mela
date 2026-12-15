import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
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
export const PUBLIC_REVIEW_URL = "https://review.eklavyapublicschool.edu.in/review.html";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

const isLoginPage = window.location.pathname.endsWith("index.html") || window.location.pathname === "/";

onAuthStateChanged(auth, async (user) => {
  if (user) {
    const tokenResult = await user.getIdTokenResult();
    if (!tokenResult.claims.admin) {
      // Secondary verification via backend
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE_URL}/admin/login`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        await signOut(auth);
        if (!isLoginPage) window.location.href = "index.html";
        return;
      }
    }
    if (isLoginPage) window.location.href = "dashboard.html";
  } else {
    if (!isLoginPage) window.location.href = "index.html";
  }
});

const loginForm = document.getElementById("adminLoginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassword").value;
    const errEl = document.getElementById("loginError");
    errEl.classList.add("hidden");

    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const token = await cred.user.getIdToken();
      const verifyRes = await fetch(`${API_BASE_URL}/admin/login`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!verifyRes.ok) {
        await signOut(auth);
        throw new Error("Access Denied: Account lacks Administrator privileges.");
      }
      window.location.href = "dashboard.html";
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove("hidden");
    }
  });
}

// Sidebar shared bindings
document.addEventListener("DOMContentLoaded", () => {
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) logoutBtn.addEventListener("click", () => signOut(auth));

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
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");
  const token = await user.getIdToken();
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };
}

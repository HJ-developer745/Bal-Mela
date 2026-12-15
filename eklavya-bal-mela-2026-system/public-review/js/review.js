import { db, API_BASE_URL } from './firebase.js';
import { collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const EMOJI_MAP = {
  "10": "🌟",
  "9": "🎉",
  "8": "😄",
  "7": "🙂",
  "6": "👍",
  "5": "😐",
  "4": "😕",
  "3": "🙁",
  "2": "😞",
  "1": "😢"
};

const PARAM_KEYS = [
  "cleanlinessHygiene",
  "decorationAmbience",
  "serviceHospitality",
  "teamCoordination",
  "valueForMoney",
  "bestMarketing",
  "disciplineEtiquettes",
  "bestTasteTogether"
];

let scannedStallId = "";

document.addEventListener("DOMContentLoaded", async () => {
  initTheme();
  parseUrlStall();
  await populateStallDropdowns();
  bindEvents();
});

function initTheme() {
  const toggleBtn = document.getElementById("themeToggle");
  if (!toggleBtn) return;
  toggleBtn.addEventListener("click", () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "light" : "dark");
  });
}

function parseUrlStall() {
  const params = new URLSearchParams(window.location.search);
  const rawStall = (params.get("stall") || "").toUpperCase().trim();
  if (/^STALL-0(0[1-9]|[1-6][0-9]|7[0-4])$/.test(rawStall)) {
    scannedStallId = rawStall;
    const banner = document.getElementById("scannedStallBanner");
    const textEl = document.getElementById("scannedStallText");
    banner.classList.remove("hidden");
    textEl.textContent = rawStall;
  }
}

async function populateStallDropdowns() {
  const stallMetadata = {};
  try {
    const q = query(collection(db, "stalls"), orderBy("stallId", "asc"));
    const snap = await getDocs(q);
    snap.forEach(doc => {
      stallMetadata[doc.id] = doc.data();
    });
  } catch (err) {
    console.warn("Falling back to numbered stall slots:", err.message);
  }

  if (scannedStallId && stallMetadata[scannedStallId]?.stallName) {
    document.getElementById("scannedStallText").textContent =
      `${scannedStallId} — ${stallMetadata[scannedStallId].stallName}`;
  }

  const dropdowns = document.querySelectorAll(".stall-dropdown");
  dropdowns.forEach(select => {
    select.innerHTML = `<option value="">-- Select Stall No. (001 to 074) --</option>`;
    for (let i = 1; i <= 74; i++) {
      const id = `STALL-${String(i).padStart(3, "0")}`;
      const info = stallMetadata[id];
      if (info && info.active === false) continue;
      const label = info && info.stallName ? `${id} – ${info.stallName}` : `${id} (Stall #${i})`;
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = label;
      select.appendChild(opt);
    }
  });
}

function bindEvents() {
  const expSelect = document.getElementById("overallExperience");
  const emojiBadge = document.getElementById("ratingEmojiBadge");
  expSelect.addEventListener("change", () => {
    emojiBadge.textContent = EMOJI_MAP[expSelect.value] || "🎪";
  });

  const mobileInput = document.getElementById("mobileNumber");
  mobileInput.addEventListener("input", () => {
    mobileInput.value = mobileInput.value.replace(/\D/g, "").slice(0, 10);
  });

  const form = document.getElementById("balMelaReviewForm");
  form.addEventListener("submit", handleFormSubmit);

  document.getElementById("submitAnotherBtn").addEventListener("click", () => {
    form.reset();
    emojiBadge.textContent = "🎪";
    document.getElementById("thankYouScreen").classList.add("hidden");
    form.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

function clearErrors() {
  document.querySelectorAll(".field-error").forEach(el => (el.textContent = ""));
  const alertBox = document.getElementById("formGlobalAlert");
  alertBox.classList.add("hidden");
  alertBox.textContent = "";
}

function setFieldError(fieldId, msg) {
  const errEl = document.getElementById(`err-${fieldId}`);
  if (errEl) errEl.textContent = msg;
}

async function handleFormSubmit(e) {
  e.preventDefault();
  clearErrors();

  const fullName = document.getElementById("fullName").value.trim();
  const mobileNumber = document.getElementById("mobileNumber").value.trim();
  const overallExperience = Number(document.getElementById("overallExperience").value);
  const likedMost = document.getElementById("likedMost").value.trim();
  const suggestions = document.getElementById("suggestions").value.trim();

  let hasError = false;

  if (fullName.length < 2) {
    setFieldError("fullName", "Please enter your full name.");
    hasError = true;
  }

  if (!/^[6-9]\d{9}$/.test(mobileNumber)) {
    setFieldError("mobileNumber", "Enter a valid 10-digit mobile number.");
    hasError = true;
  }

  if (!overallExperience || overallExperience < 1 || overallExperience > 10) {
    setFieldError("overallExperience", "Please select a rating from 1 to 10.");
    hasError = true;
  }

  if (!likedMost) {
    setFieldError("likedMost", "Please share what you liked most @ Bal Mela.");
    hasError = true;
  }

  const stallNominations = {};
  PARAM_KEYS.forEach(key => {
    const el = document.querySelector(`[name="${key}"]`);
    const val = el ? el.value : "";
    if (!val) {
      setFieldError(key, "Please select a Stall No.");
      hasError = true;
    } else {
      stallNominations[key] = val;
    }
  });

  if (hasError) return;

  const submitBtn = document.getElementById("submitReviewBtn");
  const btnText = submitBtn.querySelector(".btn-text");
  const btnSpinner = submitBtn.querySelector(".btn-spinner");

  submitBtn.disabled = true;
  btnText.textContent = "Submitting Review...";
  btnSpinner.classList.remove("hidden");

  try {
    const response = await fetch(`${API_BASE_URL}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scannedStallId: scannedStallId || null,
        fullName,
        mobileNumber,
        overallExperience,
        likedMost,
        stallNominations,
        suggestions
      })
    });

    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || "Unable to submit review.");
    }

    document.getElementById("receiptFeedbackId").textContent = result.feedbackId;
    document.getElementById("balMelaReviewForm").classList.add("hidden");
    document.getElementById("thankYouScreen").classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    const alertBox = document.getElementById("formGlobalAlert");
    alertBox.textContent = err.message || "Network error. Please try again.";
    alertBox.classList.remove("hidden");
  } finally {
    submitBtn.disabled = false;
    btnText.textContent = "Submit Bal Mela Review";
    btnSpinner.classList.add("hidden");
  }
}

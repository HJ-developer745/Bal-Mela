import { auth, API_BASE_URL, getAuthHeaders } from './auth.js';

let reviewsCache = [];

auth.onAuthStateChanged(async user => {
  if (!user) return;
  populateStallDropdown();
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE_URL}/admin/reviews`, { headers });
  const data = await res.json();
  reviewsCache = data.reviews || [];
  renderTable();
});

function populateStallDropdown() {
  const sel = document.getElementById("reviewStallFilter");
  if (!sel) return;
  for (let i = 1; i <= 74; i++) {
    const id = `STALL-${String(i).padStart(3, "0")}`;
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = id;
    sel.appendChild(opt);
  }
}

function getFilteredReviews() {
  const q = (document.getElementById("reviewSearchInput")?.value || "").toLowerCase();
  const stall = document.getElementById("reviewStallFilter")?.value || "";
  const rating = document.getElementById("reviewRatingFilter")?.value || "";

  return reviewsCache.filter(r => {
    const noms = Object.values(r.stallNominations || {});
    if (stall && r.scannedStallId !== stall && !noms.includes(stall)) return false;
    if (rating) {
      if (rating === "6" && r.overallExperience > 6) return false;
      if (rating !== "6" && String(r.overallExperience) !== rating) return false;
    }
    if (q) {
      const hay = `${r.fullName} ${r.mobileNumber} ${r.likedMost} ${r.suggestions} ${noms.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderTable() {
  const tbody = document.getElementById("allReviewsBody");
  const list = getFilteredReviews();
  tbody.innerHTML = list.map(r => {
    const n = r.stallNominations || {};
    return `
      <tr>
        <td><strong>${r.fullName}</strong></td>
        <td>${r.mobileNumber}</td>
        <td><strong>${r.overallExperience}/10</strong></td>
        <td>${n.cleanlinessHygiene || "—"}</td>
        <td>${n.decorationAmbience || "—"}</td>
        <td>${n.serviceHospitality || "—"}</td>
        <td>${n.teamCoordination || "—"}</td>
        <td>${n.valueForMoney || "—"}</td>
        <td>${n.bestMarketing || "—"}</td>
        <td>${n.disciplineEtiquettes || "—"}</td>
        <td>${n.bestTasteTogether || "—"}</td>
        <td><strong>Liked:</strong> ${r.likedMost}<br/><small>${r.suggestions || ""}</small></td>
      </tr>
    `;
  }).join("");
}

document.getElementById("reviewSearchInput")?.addEventListener("input", renderTable);
document.getElementById("reviewStallFilter")?.addEventListener("change", renderTable);
document.getElementById("reviewRatingFilter")?.addEventListener("change", renderTable);

document.getElementById("exportFilteredBtn")?.addEventListener("click", () => {
  const rows = getFilteredReviews().map(r => ({
    'Feedback ID': r.feedbackId,
    'Full Name': r.fullName,
    'Mobile': r.mobileNumber,
    'Experience (/10)': r.overallExperience,
    'A) Cleanliness': r.stallNominations?.cleanlinessHygiene || '',
    'B) Decoration': r.stallNominations?.decorationAmbience || '',
    'C) Service': r.stallNominations?.serviceHospitality || '',
    'D) Coordination': r.stallNominations?.teamCoordination || '',
    'E) Value for Money': r.stallNominations?.valueForMoney || '',
    'F) Marketing': r.stallNominations?.bestMarketing || '',
    'G) Discipline': r.stallNominations?.disciplineEtiquettes || '',
    'H) Best Taste': r.stallNominations?.bestTasteTogether || '',
    'Liked Most': r.likedMost,
    'Suggestions': r.suggestions || ''
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "FILTERED FEEDBACK");
  XLSX.writeFile(wb, "EPS_BalMela_2026_Filtered_Reviews.xlsx");
});

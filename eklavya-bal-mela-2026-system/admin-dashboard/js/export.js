import { auth, API_BASE_URL, getAuthHeaders } from './auth.js';

let analyticsData = null;
let allReviews = [];

auth.onAuthStateChanged(async user => {
  if (!user) return;
  const sel = document.getElementById("reportStallSelector");
  for (let i = 1; i <= 74; i++) {
    const id = `STALL-${String(i).padStart(3, "0")}`;
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = id;
    sel.appendChild(opt);
  }

  const headers = await getAuthHeaders();
  const [aRes, rRes] = await Promise.all([
    fetch(`${API_BASE_URL}/admin/analytics`, { headers }),
    fetch(`${API_BASE_URL}/admin/reviews`, { headers })
  ]);
  analyticsData = await aRes.json();
  const rJson = await rRes.json();
  allReviews = rJson.reviews || [];

  sel.addEventListener("change", () => renderStallReport(sel.value));
  renderStallReport("STALL-001");
});

function renderStallReport(stallId) {
  const s = analyticsData.stallStats.find(item => item.stallId === stallId);
  if (!s) return;

  document.getElementById("repStallTitle").textContent = s.stallName ? `${s.stallId} – ${s.stallName}` : s.stallId;
  document.getElementById("repStallMeta").textContent = `${s.category || "Category Unset"} • ${s.teamName || "Team Unset"}`;
  document.getElementById("repTotalVotes").textContent = s.totalVotes;
  document.getElementById("repQrScans").textContent = s.qrScans;
  document.getElementById("repAvgExp").textContent = `${s.avgEventScore} / 10`;
  document.getElementById("repParamA").textContent = s.cleanlinessHygiene;
  document.getElementById("repParamB").textContent = s.decorationAmbience;
  document.getElementById("repParamC").textContent = s.serviceHospitality;
  document.getElementById("repParamD").textContent = s.teamCoordination;
  document.getElementById("repParamE").textContent = s.valueForMoney;
  document.getElementById("repParamF").textContent = s.bestMarketing;
  document.getElementById("repParamG").textContent = s.disciplineEtiquettes;
  document.getElementById("repParamH").textContent = s.bestTasteTogether;

  const matching = allReviews.filter(r =>
    r.scannedStallId === stallId || Object.values(r.stallNominations || {}).includes(stallId)
  );

  const commentsEl = document.getElementById("stallCommentsList");
  commentsEl.innerHTML = matching.length
    ? matching.map(r => `<div style="padding:12px 0; border-bottom:1px solid var(--border);">
        <strong>${r.fullName}</strong> (${r.overallExperience}/10): ${r.likedMost}
        ${r.suggestions ? `<div class="muted">Suggestion: ${r.suggestions}</div>` : ""}
      </div>`).join("")
    : `<p class="muted">No visitor reviews associated with ${stallId} yet.</p>`;
}

document.getElementById("exportSingleStallBtn")?.addEventListener("click", async () => {
  const stallId = document.getElementById("reportStallSelector").value;
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE_URL}/admin/export?stallId=${stallId}`, { headers });
  const blob = await res.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `EPS_BalMela_2026_${stallId}_Report.xlsx`;
  a.click();
});

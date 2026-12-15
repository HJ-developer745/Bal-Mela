import { auth, API_BASE_URL, getAuthHeaders } from './auth.js';

auth.onAuthStateChanged(async user => {
  if (!user) return;
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE_URL}/admin/analytics`, { headers });
  const data = await res.json();
  if (!data.success) return;

  const ctx74 = document.getElementById("all74StallsChart");
  if (ctx74) {
    new Chart(ctx74, {
      type: "bar",
      data: {
        labels: data.stallStats.map(s => s.stallId),
        datasets: [{
          label: "Total Nominations",
          data: data.stallStats.map(s => s.totalVotes),
          backgroundColor: "#0d9488"
        }]
      },
      options: { responsive: true }
    });
  }

  const lowCtx = document.getElementById("lowest10Chart");
  if (lowCtx) {
    new Chart(lowCtx, {
      type: "bar",
      data: {
        labels: data.lowest10Stalls.map(s => s.stallId),
        datasets: [{
          label: "Total Nominations",
          data: data.lowest10Stalls.map(s => s.totalVotes),
          backgroundColor: "#64748b"
        }]
      }
    });
  }

  const params = [
    ["cleanlinessHygiene", "A) Cleanliness & Hygiene"],
    ["decorationAmbience", "B) Best Decoration & Ambience"],
    ["serviceHospitality", "C) Best Service & Hospitality"],
    ["teamCoordination", "D) Best Team Coordination"],
    ["valueForMoney", "E) Value for Money"],
    ["bestMarketing", "F) Best Marketing"],
    ["disciplineEtiquettes", "G) Discipline & Etiquettes"],
    ["bestTasteTogether", "H) Best Taste Together"]
  ];

  const listEl = document.getElementById("categoryWinnersList");
  if (listEl) {
    listEl.innerHTML = params.map(([key, label]) => {
      const winner = [...data.stallStats].sort((a, b) => b[key] - a[key])[0];
      return `<div style="padding:10px 0; border-bottom:1px solid var(--border);">
        <strong>${label}:</strong> ${winner && winner[key] > 0 ? `${winner.stallId} (${winner[key]} votes)` : "No votes yet"}
      </div>`;
    }).join("");
  }
});
